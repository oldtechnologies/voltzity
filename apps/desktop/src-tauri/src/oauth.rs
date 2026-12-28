//! Cross-platform Desktop OAuth 2.0 loopback flow (RFC 8252).
//! Opens the OS default browser, captures the authorization code on `127.0.0.1:<port>/callback`,
//! and exchanges it in Rust so client secrets never enter the WebView JS bundle.

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::time::Duration;
use tauri::AppHandle;
use tauri_plugin_opener::OpenerExt;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpListener;
use voltzity_core::diagnostics::{log_error, log_info};

const ALLOWED_OAUTH_HOSTS: &[&str] = &[
    "accounts.google.com",
    "oauth2.googleapis.com",
    "www.facebook.com",
    "graph.facebook.com",
];

/// Validates that an OAuth endpoint uses HTTPS and belongs to an allowlisted Google/Facebook host.
pub fn validate_oauth_endpoint(url_str: &str) -> Result<reqwest::Url, String> {
    let parsed = reqwest::Url::parse(url_str)
        .map_err(|_| "Invalid OAuth endpoint URL.".to_string())?;
    if parsed.scheme() != "https" {
        return Err("OAuth endpoints must use HTTPS.".to_string());
    }
    let host = parsed
        .host_str()
        .ok_or_else(|| "OAuth endpoint missing host.".to_string())?;
    if !ALLOWED_OAUTH_HOSTS.iter().any(|allowed| host.eq_ignore_ascii_case(allowed)) {
        return Err(format!("Untrusted OAuth endpoint host: {host}"));
    }
    Ok(parsed)
}

/// Token payload returned to the frontend for Cloudflare Worker OAuth verification.
#[derive(Debug, Serialize, Deserialize)]
pub struct OAuthTokenResponse {
    pub id_token: Option<String>,
    pub access_token: Option<String>,
}

fn percent_encode(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for b in input.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(b as char);
            }
            _ => out.push_str(&format!("%{:02X}", b)),
        }
    }
    out
}

fn parse_query_params(request_line: &str) -> HashMap<String, String> {
    let mut params = HashMap::new();
    let Some(path) = request_line.split_whitespace().nth(1) else {
        return params;
    };
    let Some((_, query)) = path.split_once('?') else {
        return params;
    };
    for pair in query.split('&') {
        if let Some((k, v)) = pair.split_once('=') {
            params.insert(k.to_string(), url_decode(v));
        }
    }
    params
}

fn url_decode(input: &str) -> String {
    let mut out = Vec::with_capacity(input.len());
    let bytes = input.as_bytes();
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let Ok(val) = u8::from_str_radix(
                std::str::from_utf8(&bytes[i + 1..i + 3]).unwrap_or(""),
                16,
            ) {
                out.push(val);
                i += 3;
                continue;
            }
        } else if bytes[i] == b'+' {
            out.push(b' ');
            i += 1;
            continue;
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).to_string()
}

/// Runs an ephemeral `127.0.0.1` loopback OAuth PKCE flow in the OS browser.
#[tauri::command]
#[allow(clippy::too_many_arguments)] // Tauri IPC command args map directly to invoke payload keys.
pub async fn oauth_loopback_sign_in(
    app: AppHandle,
    provider: String,
    auth_endpoint: String,
    token_endpoint: String,
    client_id: String,
    client_secret: Option<String>,
    scope: String,
    code_challenge: String,
    code_verifier: String,
    state: String,
) -> Result<OAuthTokenResponse, String> {
    let valid_auth = validate_oauth_endpoint(&auth_endpoint)?;
    let valid_token = validate_oauth_endpoint(&token_endpoint)?;
    log_info("OAuth", &format!("Starting loopback OAuth flow for provider={provider}"));

    let listener = TcpListener::bind("127.0.0.1:0")
        .await
        .map_err(|e| format!("Failed to bind OAuth loopback listener: {e}"))?;
    let port = listener
        .local_addr()
        .map_err(|e| format!("Failed to read OAuth loopback port: {e}"))?
        .port();
    let redirect_uri = format!("http://127.0.0.1:{port}/callback");

    let mut auth_url = format!(
        "{valid_auth}?client_id={}&redirect_uri={}&response_type=code&scope={}&code_challenge={}&code_challenge_method=S256&state={}",
        percent_encode(&client_id),
        percent_encode(&redirect_uri),
        percent_encode(&scope),
        percent_encode(&code_challenge),
        percent_encode(&state),
    );
    if provider == "google" {
        auth_url.push_str("&prompt=select_account");
    }

    app.opener()
        .open_url(auth_url, None::<&str>)
        .map_err(|e| format!("Failed to open system browser for OAuth: {e}"))?;

    let (mut socket, _) = tokio::time::timeout(Duration::from_secs(120), listener.accept())
        .await
        .map_err(|_| "OAuth sign-in timed out. Please try again.".to_string())?
        .map_err(|e| format!("OAuth loopback accept failed: {e}"))?;

    let mut buf = [0u8; 4096];
    let n = socket
        .read(&mut buf)
        .await
        .map_err(|e| format!("Failed to read OAuth callback: {e}"))?;
    let req_text = String::from_utf8_lossy(&buf[..n]);
    let request_line = req_text.lines().next().unwrap_or("");
    let params = parse_query_params(request_line);

    let html = "<!doctype html><html><body style='font-family:sans-serif;background:#0b1020;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;margin:0'><div style='text-align:center'><h2>Voltzity Sign-In Complete</h2><p>You can close this tab and return to Voltzity.</p></div></body></html>";
    let http_res = format!(
        "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
        html.len(),
        html
    );
    let _ = socket.write_all(http_res.as_bytes()).await;
    let _ = socket.shutdown().await;

    if let Some(err) = params.get("error") {
        return Err(format!("OAuth sign-in cancelled or failed: {err}"));
    }
    if params.get("state").map(String::as_str) != Some(state.as_str()) {
        return Err("Invalid OAuth callback state.".to_string());
    }
    let code = params
        .get("code")
        .filter(|c| !c.is_empty())
        .ok_or_else(|| "Missing OAuth authorization code.".to_string())?;

    let mut form = vec![
        ("client_id", client_id),
        ("code", code.clone()),
        ("code_verifier", code_verifier),
        ("redirect_uri", redirect_uri),
        ("grant_type", "authorization_code".to_string()),
    ];
    if let Some(secret) = client_secret.filter(|s| !s.trim().is_empty()) {
        form.push(("client_secret", secret));
    }

    let client = reqwest::Client::new();
    let res = client
        .post(valid_token)
        .form(&form)
        .send()
        .await
        .map_err(|e| {
            log_error("OAuth", &format!("OAuth token request failed: {e}"));
            format!("OAuth token request failed: {e}")
        })?;

    if !res.status().is_success() {
        let status = res.status();
        log_error("OAuth", &format!("OAuth token exchange failed with status {status}"));
        return Err(format!("OAuth token exchange failed ({status})."));
    }

    log_info("OAuth", &format!("Completed loopback OAuth flow for provider={provider}"));
    res.json::<OAuthTokenResponse>()
        .await
        .map_err(|e| format!("Failed to parse OAuth token response: {e}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn allows_only_trusted_https_oauth_endpoints() {
        assert!(validate_oauth_endpoint("https://accounts.google.com/o/oauth2/v2/auth").is_ok());
        assert!(validate_oauth_endpoint("https://oauth2.googleapis.com/token").is_ok());
        assert!(validate_oauth_endpoint("https://www.facebook.com/v20.0/dialog/oauth").is_ok());
        assert!(validate_oauth_endpoint("https://graph.facebook.com/v20.0/oauth/access_token").is_ok());

        assert!(validate_oauth_endpoint("http://accounts.google.com/o/oauth2/v2/auth").is_err());
        assert!(validate_oauth_endpoint("https://evil.example.com/oauth").is_err());
        assert!(validate_oauth_endpoint("not-a-url").is_err());
    }

    #[test]
    fn parses_query_params_and_decodes_values() {
        let params = parse_query_params("GET /callback?code=abc%2B123&state=xyz_1 HTTP/1.1");
        assert_eq!(params.get("code").map(String::as_str), Some("abc+123"));
        assert_eq!(params.get("state").map(String::as_str), Some("xyz_1"));
    }
}
