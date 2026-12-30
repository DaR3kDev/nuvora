//! Percentages have up to two decimals. Everything is done with whole hundredths of a percent, so
//! a decimal like 33.33 never leaves a rounding error in the pesos.

fn to_hundredths(percent: f64) -> i64 {
    (percent * 100.0).round() as i64
}

/// Reads "12,5" and "12.5" alike. Empty is 0, and what is not a percentage is `None`.
#[uniffi::export]
pub fn parse_percent(text: String) -> Option<f64> {
    let clean = text.trim().replace(',', ".");
    if clean.is_empty() {
        return Some(0.0);
    }
    let (whole, decimals) = clean.split_once('.').unwrap_or((&clean, ""));
    let digits = |part: &str| part.bytes().all(|one| one.is_ascii_digit());
    let written = (1..=3).contains(&whole.len()) && decimals.len() <= 2;
    (written && digits(whole) && digits(decimals))
        .then(|| clean.parse().ok())
        .flatten()
}

/// 12.5 → "12,5", the way decimals are written in Colombia.
#[uniffi::export]
pub fn format_percent(percent: f64) -> String {
    (to_hundredths(percent) as f64 / 100.0)
        .to_string()
        .replace('.', ",")
}

/// Whole pesos, rounded down.
#[uniffi::export]
pub fn share_of(amount: i64, percent: f64) -> i64 {
    amount * to_hundredths(percent) / 10_000
}

/// How much of the goal is saved, from 0 to 100. Only a complete goal reaches 100.
#[uniffi::export]
pub fn goal_percent(balance: i64, goal: i64) -> i32 {
    if goal <= 0 {
        return 0;
    }
    (balance.max(0).saturating_mul(100) / goal).min(100) as i32
}

#[uniffi::export]
pub fn sum_percents(percents: Vec<f64>) -> f64 {
    percents.into_iter().map(to_hundredths).sum::<i64>() as f64 / 100.0
}

/// Whole pesos for each percentage, in order. When they add up to 100, the last one takes what
/// rounding leaves over, so the amounts add up to `total`.
#[uniffi::export]
pub fn split_salary(total: i64, percents: Vec<f64>) -> Vec<i64> {
    let mut amounts: Vec<i64> = percents.iter().map(|one| share_of(total, *one)).collect();
    let shared: i64 = amounts.iter().sum();
    if sum_percents(percents) == 100.0
        && let Some(last) = amounts.last_mut()
    {
        *last += total - shared;
    }
    amounts
}
