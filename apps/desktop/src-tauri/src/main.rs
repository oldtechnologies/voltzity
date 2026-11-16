//! Application binary entrypoint dispatching GUI or Native Messaging subcommand.

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    let args: Vec<String> = std::env::args().collect();

    // Check if invoked as browser Native Messaging host
    if args.iter().any(|arg| arg == "--native-messaging" || arg.contains("voltzity-host")) {
        if let Err(e) = voltzity_desktop_lib::native_messaging::run_host_loop() {
            eprintln!("Voltzity Native Messaging Host error: {}", e);
            std::process::exit(1);
        }
        return;
    }

    voltzity_desktop_lib::run();
}
