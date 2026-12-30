//! Days of the calendar, without hours or time zones.

const MONTHS: [&str; 12] = [
    "enero",
    "febrero",
    "marzo",
    "abril",
    "mayo",
    "junio",
    "julio",
    "agosto",
    "septiembre",
    "octubre",
    "noviembre",
    "diciembre",
];
const WEEKDAYS: [&str; 7] = [
    "Domingo",
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
];

pub(crate) fn month_name(month: i64) -> &'static str {
    MONTHS[(month - 1).rem_euclid(12) as usize]
}

pub(crate) fn last_day(year: i64, month: i64) -> i64 {
    match month {
        2 if year % 4 == 0 && (year % 100 != 0 || year % 400 == 0) => 29,
        2 => 28,
        4 | 6 | 9 | 11 => 30,
        _ => 31,
    }
}

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub(crate) struct Day {
    pub year: i64,
    pub month: i64,
    pub day: i64,
}

impl Day {
    /// Only YYYY-MM-DD, of this century, and only if it exists.
    pub fn read(text: &str) -> Option<Self> {
        let bytes = text.as_bytes();
        if bytes.len() != 10 || bytes[4] != b'-' || bytes[7] != b'-' {
            return None;
        }
        let year = digits(bytes, 0, 4)?;
        let month = digits(bytes, 5, 7)?;
        let day = digits(bytes, 8, 10)?;
        ((2000..=2099).contains(&year)
            && (1..=12).contains(&month)
            && (1..=last_day(year, month)).contains(&day))
        .then_some(Self { year, month, day })
    }

    pub fn write(self) -> String {
        format!("{:04}-{:02}-{:02}", self.year, self.month, self.day)
    }

    pub fn before(self) -> Self {
        if self.day > 1 {
            return Self {
                day: self.day - 1,
                ..self
            };
        }
        let (year, month) = if self.month > 1 {
            (self.year, self.month - 1)
        } else {
            (self.year - 1, 12)
        };
        Self {
            year,
            month,
            day: last_day(year, month),
        }
    }

    pub fn plus(self, days: i64) -> Self {
        let last = last_day(self.year, self.month);
        if self.day + days <= last {
            return Self {
                day: self.day + days,
                ..self
            };
        }
        let rest = self.day + days - last - 1;
        let first = if self.month < 12 {
            Self {
                month: self.month + 1,
                day: 1,
                ..self
            }
        } else {
            Self {
                year: self.year + 1,
                month: 1,
                day: 1,
            }
        };
        first.plus(rest)
    }

    /// How many have passed since a fixed one.
    pub fn number(self) -> i64 {
        // Counting the years from March leaves the leap day at the end.
        let (year, month) = if self.month > 2 {
            (self.year, self.month - 3)
        } else {
            (self.year - 1, self.month + 9)
        };
        365 * year + year / 4 - year / 100 + year / 400 + (153 * month + 2) / 5 + self.day
    }

    /// Sakamoto's method.
    pub fn weekday(self) -> &'static str {
        const SHIFTS: [i64; 12] = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
        let year = if self.month < 3 {
            self.year - 1
        } else {
            self.year
        };
        let days = year + year / 4 - year / 100 + year / 400;
        let index = (days + SHIFTS[(self.month - 1) as usize] + self.day).rem_euclid(7);
        WEEKDAYS[index as usize]
    }
}

pub(crate) fn digits(bytes: &[u8], from: usize, to: usize) -> Option<i64> {
    bytes[from..to].iter().try_fold(0, |number, one| {
        one.is_ascii_digit()
            .then(|| number * 10 + i64::from(one - b'0'))
    })
}
