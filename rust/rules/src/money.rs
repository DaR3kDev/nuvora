/// Largest amount a single field accepts, in whole pesos.
pub const MAX_AMOUNT: i64 = 999_999_999_999;

/// "1200000" → "1.200.000"
#[uniffi::export]
pub fn group_digits(digits: String) -> String {
    let count = digits.chars().count();
    let mut grouped = String::with_capacity(count + count / 3);
    for (index, digit) in digits.chars().enumerate() {
        if index > 0 && (count - index).is_multiple_of(3) {
            grouped.push('.');
        }
        grouped.push(digit);
    }
    grouped
}

/// 1200000 → "$ 1.200.000". The space does not break, so the sign never ends a line alone.
#[uniffi::export]
pub fn format_money(amount: i64) -> String {
    let sign = if amount < 0 { "-" } else { "" };
    format!(
        "{sign}$\u{a0}{}",
        group_digits(amount.unsigned_abs().to_string())
    )
}

/// Whole pesos in what was typed or pasted. The cents of "35.000,00" are left out.
#[uniffi::export]
pub fn read_money(text: String) -> i64 {
    without_cents(text.trim_end())
        .chars()
        .filter(char::is_ascii_digit)
        // Far more than the largest amount, and it always fits.
        .take(15)
        .fold(0, |amount, digit| {
            amount * 10 + i64::from(digit as u8 - b'0')
        })
}

/// Cents are one or two digits after a comma: with three, the comma is separating thousands.
fn without_cents(text: &str) -> &str {
    match text.rsplit_once(',') {
        Some((pesos, cents))
            if matches!(cents.len(), 1 | 2) && cents.bytes().all(|one| one.is_ascii_digit()) =>
        {
            pesos
        }
        _ => text,
    }
}
