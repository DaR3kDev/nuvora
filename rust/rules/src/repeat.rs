//! When something happens again.

use crate::day::{Day, last_day};

/// A day of a month, or its last one when the month is shorter. `month` may go past 12.
fn day_of(year: i64, month: i64, day: i64) -> Day {
    let year = year + (month - 1).div_euclid(12);
    let month = (month - 1).rem_euclid(12) + 1;
    Day {
        year,
        month,
        day: day.min(last_day(year, month)),
    }
}

/// The first date after `after` of something that started on `start`: "weekly", "fortnight",
/// "monthly" or "yearly". Counting from the start keeps a 31 as the end of every month, instead of
/// moving to the 28 after February. A day that cannot be read leaves `after` as it is.
#[uniffi::export]
pub fn next_date(start: String, frequency: String, after: String) -> String {
    let (Some(first), Some(last)) = (Day::read(&start), Day::read(&after)) else {
        return after;
    };
    if first > last {
        return start;
    }
    let Day { year, month, .. } = last;
    let candidates = match frequency.as_str() {
        "weekly" => {
            let passed = (last.number() - first.number()).rem_euclid(7);
            vec![last.plus(7 - passed)]
        }
        // How salaries are paid in Colombia: the 15th and the last day.
        "fortnight" => vec![
            day_of(year, month, 15),
            day_of(year, month, 31),
            day_of(year, month + 1, 15),
        ],
        "yearly" => vec![
            day_of(year, first.month, first.day),
            day_of(year + 1, first.month, first.day),
        ],
        _ => vec![
            day_of(year, month, first.day),
            day_of(year, month + 1, first.day),
        ],
    };
    let next = candidates.into_iter().find(|one| *one > last);
    next.map_or(after, Day::write)
}

/// The next time a day of the month comes after `date`.
#[uniffi::export]
pub fn next_day(day: i32, date: String) -> String {
    let Some(from) = Day::read(&date) else {
        return date;
    };
    let in_month = day_of(from.year, from.month, i64::from(day));
    let next = if in_month > from {
        in_month
    } else {
        day_of(from.year, from.month + 1, i64::from(day))
    };
    next.write()
}
