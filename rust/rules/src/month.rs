use crate::day::{Day, digits, last_day, month_name};

/// Written YYYY-MM, and YYYY-MM~DD for who starts it on another day, such as payday.
#[derive(Clone, Copy)]
struct Month {
    year: i64,
    number: i64,
    start: i64,
}

impl Month {
    fn read(text: &str) -> Option<Self> {
        let bytes = text.as_bytes();
        if !matches!(bytes.len(), 7 | 10) || bytes[4] != b'-' {
            return None;
        }
        let (year, number) = (digits(bytes, 0, 4)?, digits(bytes, 5, 7)?);
        let start = match bytes.len() {
            10 if bytes[7] == b'~' => digits(bytes, 8, 10).filter(|day| (2..=31).contains(day))?,
            10 => return None,
            _ => 1,
        };
        (1..=12).contains(&number).then_some(Self {
            year,
            number,
            start,
        })
    }

    fn write(self) -> String {
        let name = format!("{:04}-{:02}", self.year, self.number);
        if self.start == 1 {
            name
        } else {
            format!("{name}~{:02}", self.start)
        }
    }

    fn shift(self, months: i64) -> Self {
        let all = self.year * 12 + self.number - 1 + months;
        Self {
            year: all.div_euclid(12),
            number: all.rem_euclid(12) + 1,
            ..self
        }
    }

    /// Paid from the 16 on, the money is for the month that comes: it takes the name of that one.
    fn first_day(self) -> Day {
        let Self {
            year,
            number: month,
            ..
        } = if self.start > 15 {
            self.shift(-1)
        } else {
            self
        };
        Day {
            year,
            month,
            day: self.start.min(last_day(year, month)),
        }
    }
}

/// The month a day belongs to, when they start on `start`. Empty if the day does not exist.
#[uniffi::export]
pub fn month_at(day: String, start: i32) -> String {
    let Some(day) = Day::read(&day) else {
        return String::new();
    };
    let month = Month {
        year: day.year,
        number: day.month,
        start: i64::from(start.clamp(1, 31)),
    };
    let next = month.shift(1);
    if day < month.first_day() {
        month.shift(-1).write()
    } else if day < next.first_day() {
        month.write()
    } else {
        next.write()
    }
}

/// Another month with the same start. One that cannot be read stays as it is.
#[uniffi::export]
pub fn shift_month(month: String, by: i32) -> String {
    Month::read(&month).map_or(month, |one| one.shift(i64::from(by)).write())
}

/// First and last day of a month. Empty if it cannot be read.
#[uniffi::export]
pub fn range_of(month: String) -> Vec<String> {
    let Some(month) = Month::read(&month) else {
        return Vec::new();
    };
    vec![
        month.first_day().write(),
        month.shift(1).first_day().before().write(),
    ]
}

/// "Diciembre 2026"
#[uniffi::export]
pub fn format_month(month: String) -> String {
    let Some(Month { year, number, .. }) = Month::read(&month) else {
        return month;
    };
    let name = month_name(number);
    format!("{}{} {year}", name[..1].to_uppercase(), &name[1..])
}

/// "Del 25 de diciembre al 24 de enero", for the months that do not start on the 1.
#[uniffi::export]
pub fn format_range(month: String) -> Option<String> {
    let month = Month::read(&month).filter(|month| month.start > 1)?;
    let (first, last) = (month.first_day(), month.shift(1).first_day().before());
    let write = |day: Day| format!("{} de {}", day.day, month_name(day.month));
    Some(format!("Del {} al {}", write(first), write(last)))
}

/// Of a month, counting today. 0 for the ones that are not the current one.
#[uniffi::export]
pub fn days_left(month: String, today: String) -> i32 {
    let (Some(month), Some(today)) = (Month::read(&month), Day::read(&today)) else {
        return 0;
    };
    let next = month.shift(1).first_day();
    if today < month.first_day() || today >= next {
        return 0;
    }
    (next.number() - today.number()) as i32
}

/// "26 de diciembre". Adds any year that is not the one of `today`.
#[uniffi::export]
pub fn format_day_of_month(day: String, today: String) -> String {
    let Some(one) = Day::read(&day) else {
        return day;
    };
    let text = format!("{} de {}", one.day, month_name(one.month));
    if Day::read(&today).is_some_and(|today| today.year == one.year) {
        text
    } else {
        format!("{text} de {}", one.year)
    }
}

/// "Viernes 25 de diciembre". Adds any year that is not the one of `today`.
#[uniffi::export]
pub fn format_day(day: String, today: String) -> String {
    let (Some(one), Some(today)) = (Day::read(&day), Day::read(&today)) else {
        return day;
    };
    if one == today {
        return "Hoy".into();
    }
    if one == today.before() {
        return "Ayer".into();
    }
    let text = format!("{} {} de {}", one.weekday(), one.day, month_name(one.month));
    if one.year == today.year {
        text
    } else {
        format!("{text} de {}", one.year)
    }
}
