//! The cases that the server is also checked with, in `tests/project/rust-rules.test.ts`.

use nuvora_rules::*;
use serde_json::{Value, json};

fn text(value: &Value) -> String {
    value.as_str().unwrap_or_default().to_owned()
}

fn numbers(value: &Value) -> Vec<f64> {
    let list = value.as_array().unwrap().iter();
    list.map(|one| one.as_f64().unwrap()).collect()
}

fn run(rule: &str, input: &[Value]) -> Value {
    let word = |index: usize| text(&input[index]);
    let number = |index: usize| input[index].as_i64().unwrap_or_default();
    let field = |name: &str| text(&input[0][name]);
    let maybe = |name: &str| input[0][name].as_i64();
    let day = |name: &str| maybe(name).map(|day| day as i32);
    match rule {
        "formatMoney" => json!(format_money(number(0))),
        "readMoney" => json!(read_money(word(0))),
        "monthAt" => json!(month_at(word(0), number(1) as i32)),
        "shiftMonth" => json!(shift_month(word(0), number(1) as i32)),
        "rangeOf" => json!(range_of(word(0))),
        "formatMonth" => json!(format_month(word(0))),
        "formatRange" => json!(format_range(word(0))),
        "formatDay" => json!(format_day(word(0), word(1))),
        "parsePercent" => json!(parse_percent(word(0))),
        "formatPercent" => json!(format_percent(input[0].as_f64().unwrap())),
        "shareOf" => json!(share_of(number(0), input[1].as_f64().unwrap())),
        "goalPercent" => json!(goal_percent(number(0), number(1))),
        "daysLeft" => json!(days_left(word(0), word(1))),
        "formatDayOfMonth" => json!(format_day_of_month(word(0), word(1))),
        "suggestIcon" => json!(suggest_icon(word(0))),
        "sumPercents" => json!(sum_percents(numbers(&input[0]))),
        "splitSalary" => json!(split_salary(number(0), numbers(&input[1]))),
        "nextDate" => json!(next_date(word(0), word(1), word(2))),
        "nextDay" => json!(next_day(number(0) as i32, word(1))),
        "category" => json!(check_category(field("name"))),
        "budget" => json!(check_budget(maybe("limit").unwrap())),
        "debt" => json!(check_debt(
            field("person"),
            maybe("amount").unwrap(),
            field("date"),
            input[0]["dueDate"].as_str().map(str::to_owned),
            field("note"),
        )),
        "plan" => json!(check_plan(
            input[0].as_array().unwrap().iter().map(text).collect(),
            input[1]
                .as_array()
                .unwrap()
                .iter()
                .map(Value::as_f64)
                .collect(),
        )),
        "movement" => json!(check_movement(
            maybe("amount").unwrap(),
            field("categoryId"),
            field("accountId"),
            field("date"),
            field("note"),
        )),
        "transfer" => json!(check_transfer(
            maybe("amount").unwrap(),
            field("fromAccountId"),
            field("toAccountId"),
            field("date"),
            field("note"),
        )),
        "account" => json!(check_account(
            field("name"),
            maybe("initialBalance").unwrap(),
            maybe("creditLimit"),
            day("cutoffDay"),
            day("paymentDay"),
        )),
        "pocket" => {
            json!(check_pocket(
                field("name"),
                field("accountId"),
                maybe("goalAmount")
            ))
        }
        _ => panic!("There is no rule {rule}"),
    }
}

#[test]
fn answers_the_same_as_the_server() {
    let cases: Value = serde_json::from_str(include_str!("cases.json")).unwrap();
    let mut checked = 0;
    for (rule, cases) in cases.as_object().unwrap() {
        for case in cases.as_array().unwrap() {
            let (input, expected) = (case[0].as_array().unwrap(), &case[1]);
            let answer = run(rule, input);
            // 12 and 12.0 are the same number for the server.
            let same = answer == *expected
                || answer
                    .as_f64()
                    .zip(expected.as_f64())
                    .is_some_and(|(a, b)| a == b);
            assert!(same, "{rule}{input:?}: {answer} instead of {expected}");
            checked += 1;
        }
    }
    assert!(checked > 100);
}

#[test]
fn what_cannot_be_read_does_not_break_it() {
    for odd in [
        "",
        "2026",
        "2026-13",
        "2026-1é",
        "2026-12~99",
        "áéíóú",
        "2026-02-30",
    ] {
        assert_eq!(month_at(odd.into(), 1), "");
        assert_eq!(shift_month(odd.into(), 1), odd);
        assert!(range_of(odd.into()).is_empty());
        assert_eq!(format_day(odd.into(), "2026-12-29".into()), odd);
    }
    assert_eq!(goal_percent(5, 0), 0);
}
