//! The rules that the app and the server have to agree on. The ones of the server are still in
//! TypeScript: `tests/cases.json` is checked against both, so they cannot drift apart.

mod checks;
mod day;
mod icon;
mod money;
mod month;
mod percent;
mod repeat;

pub use checks::*;
pub use icon::*;
pub use money::*;
pub use month::*;
pub use percent::*;
pub use repeat::*;

uniffi::setup_scaffolding!();
