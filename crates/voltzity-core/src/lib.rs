//! # Voltzity Core Engine
//!
//! High-performance, cross-platform engine for system optimization,
//! memory hibernation, safe multi-stage storage cleanup, duplicate detection,
//! SQLite rule persistence, and encrypted local LAN synchronization.

#![deny(missing_docs)]

pub mod autopilot;
pub mod diagnostics;
pub mod error;
pub mod hibernation;
pub mod license;
pub mod storage;
pub mod sync;
pub mod telemetry;
pub mod utils;

pub use error::{VoltzError, VoltzResult};
