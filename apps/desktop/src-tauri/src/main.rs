//! Application binary entrypoint dispatching GUI or Native Messaging subcommand.

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    let args: Vec<String> = std::env::args().collect();

    // Check if invoked as browser Native Messaging host (explicit flag or host binary name)
    let is_native_host = args.iter().skip(1).any(|arg| arg == "--native-messaging")
        || args
            .first()
            .map(|exe| exe.contains("voltzity-host"))
            .unwrap_or(false);

    if is_native_host {
        if let Err(e) = voltzity_desktop_lib::native_messaging::run_host_loop() {
            eprintln!("Voltzity Native Messaging Host error: {}", e);
            std::process::exit(1);
        }
        return;
    }

    voltzity_desktop_lib::run();
}
