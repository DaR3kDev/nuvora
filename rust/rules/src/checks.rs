//! What can be saved. Each check answers with what to say when something is wrong. The server
//! checks it again: this only avoids sending what it is going to refuse.

use crate::day::Day;
use crate::money::MAX_AMOUNT;
use crate::percent::{format_percent, sum_percents};

type Check = Result<(), &'static str>;

fn ensure(valid: bool, message: &'static str) -> Check {
    if valid { Ok(()) } else { Err(message) }
}

fn answer(check: Check) -> Option<String> {
    check.err().map(str::to_owned)
}

/// Whole characters, as the server counts them: an emoji is one.
fn length(text: &str) -> usize {
    text.trim().chars().count()
}

fn amount(value: i64) -> Check {
    ensure(value >= 1, "Escribe un valor mayor que cero.")?;
    ensure(value <= MAX_AMOUNT, "El valor es demasiado grande.")
}

fn name(text: &str, missing: &'static str) -> Check {
    ensure(length(text) > 0, missing)?;
    ensure(length(text) <= 40, "El nombre admite máximo 40 caracteres.")
}

fn note(text: &str) -> Check {
    ensure(length(text) <= 120, "La nota admite máximo 120 caracteres.")
}

fn day(text: &str) -> Check {
    ensure(
        Day::read(text).is_some(),
        "Escribe la fecha como AAAA-MM-DD, por ejemplo 2026-01-31.",
    )
}

/// An income or an expense.
#[uniffi::export]
pub fn check_movement(
    value: i64,
    category_id: String,
    account_id: String,
    date: String,
    text: String,
) -> Option<String> {
    answer((|| {
        amount(value)?;
        ensure(!category_id.is_empty(), "Elige una categoría.")?;
        ensure(!account_id.is_empty(), "Elige una cuenta.")?;
        day(&date)?;
        note(&text)
    })())
}

#[uniffi::export]
pub fn check_transfer(
    value: i64,
    from_account_id: String,
    to_account_id: String,
    date: String,
    text: String,
) -> Option<String> {
    answer((|| {
        amount(value)?;
        ensure(!from_account_id.is_empty(), "Elige de qué cuenta sale.")?;
        ensure(!to_account_id.is_empty(), "Elige a qué cuenta llega.")?;
        ensure(
            from_account_id != to_account_id,
            "Elige dos cuentas distintas.",
        )?;
        day(&date)?;
        note(&text)
    })())
}

#[uniffi::export]
pub fn check_account(
    text: String,
    initial_balance: i64,
    credit_limit: Option<i64>,
    cutoff_day: Option<i32>,
    payment_day: Option<i32>,
) -> Option<String> {
    let is_day = |day: Option<i32>| day.is_none_or(|day| (1..=31).contains(&day));
    answer((|| {
        name(&text, "Escribe un nombre para la cuenta.")?;
        ensure(
            initial_balance.abs() <= MAX_AMOUNT,
            "El saldo inicial es demasiado grande.",
        )?;
        if let Some(limit) = credit_limit {
            ensure(limit >= 1, "Escribe un cupo mayor que cero.")?;
            ensure(limit <= MAX_AMOUNT, "El cupo es demasiado grande.")?;
        }
        ensure(is_day(cutoff_day), "Escribe un día de corte entre 1 y 31.")?;
        ensure(is_day(payment_day), "Escribe un día de pago entre 1 y 31.")?;
        ensure(
            cutoff_day.is_some() == payment_day.is_some(),
            "Escribe los dos días, el de corte y el de pago, o ninguno.",
        )
    })())
}

#[uniffi::export]
pub fn check_pocket(text: String, account_id: String, goal: Option<i64>) -> Option<String> {
    answer((|| {
        name(&text, "Escribe un nombre para la cajita.")?;
        ensure(!account_id.is_empty(), "Elige una cuenta.")?;
        goal.map_or(Ok(()), amount)
    })())
}

#[uniffi::export]
pub fn check_category(text: String) -> Option<String> {
    answer(name(&text, "Escribe un nombre para la categoría."))
}

#[uniffi::export]
pub fn check_budget(limit: i64) -> Option<String> {
    answer((|| {
        ensure(limit >= 1, "Escribe un tope mayor que cero.")?;
        ensure(limit <= MAX_AMOUNT, "El tope es demasiado grande.")
    })())
}

/// Money that someone owes. Without `due_date` it has no date to be paid.
#[uniffi::export]
pub fn check_debt(
    person: String,
    value: i64,
    date: String,
    due_date: Option<String>,
    text: String,
) -> Option<String> {
    let written = |day: &str| {
        ensure(
            Day::read(day).is_some(),
            "Escribe la fecha como AAAA-MM-DD.",
        )
    };
    answer((|| {
        name(&person, "Escribe con quién es la deuda.")?;
        amount(value)?;
        written(&date)?;
        if let Some(due_date) = &due_date {
            written(due_date)?;
        }
        note(&text)?;
        ensure(
            due_date.is_none_or(|due_date| due_date >= date),
            "La fecha para pagar no puede ser antes de la deuda.",
        )
    })())
}

/// The parts in which a salary is shared out. A percentage that cannot be read is `None`.
#[uniffi::export]
pub fn check_plan(names: Vec<String>, percents: Vec<Option<f64>>) -> Option<String> {
    if names.is_empty() {
        return Some("Agrega al menos una parte.".into());
    }
    for (name, percent) in names.iter().zip(&percents) {
        let check = ensure(length(name) > 0, "Escribe un nombre.")
            .and_then(|()| ensure(length(name) <= 30, "El nombre admite máximo 30 caracteres."))
            .and_then(|()| {
                ensure(
                    percent.is_some_and(|percent| (1.0..=100.0).contains(&percent)),
                    "Escribe un porcentaje entre 1 y 100, con máximo dos decimales.",
                )
            });
        if check.is_err() {
            return answer(check);
        }
    }
    let total = sum_percents(percents.into_iter().flatten().collect());
    if total > 100.0 {
        let total = format_percent(total);
        return Some(format!("Las partes suman {total} %. El máximo es 100 %."));
    }
    let mut known: Vec<String> = names
        .iter()
        .map(|name| name.trim().to_lowercase())
        .collect();
    known.sort();
    known.dedup();
    (known.len() < names.len()).then(|| "Hay dos partes con el mismo nombre.".into())
}
