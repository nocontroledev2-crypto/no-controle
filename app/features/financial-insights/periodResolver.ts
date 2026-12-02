import type {
  Period,
} from "../../context/periodTypes";

import type {
  FinancialDateRange,
  ResolvedFinancialPeriod,
} from "./types";

const MONTH_NAMES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

function startOfDay(date: Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

function endOfDay(date: Date) {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}

function addDays(
  date: Date,
  days: number
) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function startOfWeek(date: Date) {
  const result = startOfDay(date);
  const day = result.getDay();
  const diff =
    day === 0
      ? -6
      : 1 - day;

  result.setDate(
    result.getDate() + diff
  );

  return result;
}

function endOfWeek(date: Date) {
  return endOfDay(
    addDays(startOfWeek(date), 6)
  );
}

function formatDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");
  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function parseDateKey(
  value: string
): Date {
  const parts = value.split("-");

  if (parts.length !== 3) {
    throw new Error(
      `Data inválida: ${value}`
    );
  }

  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);

  const parsed =
    new Date(year, month - 1, day);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    throw new Error(
      `Data inválida: ${value}`
    );
  }

  return startOfDay(parsed);
}

function createRange(
  start: Date,
  end: Date,
  label: string,
  complete: boolean
): FinancialDateRange {
  return {
    startDate: formatDateKey(start),
    endDate: formatDateKey(end),
    label,
    complete,
  };
}

function monthLabel(
  date: Date
) {
  return `${
    MONTH_NAMES[date.getMonth()]
  } de ${date.getFullYear()}`;
}

function dayLabel(
  date: Date
) {
  return date.toLocaleDateString(
    "pt-BR",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }
  );
}

type ResolveFinancialPeriodParams = {
  period: Period;
  today: Date;
  customStartDate?: string | null;
  customEndDate?: string | null;
};

export function resolveFinancialPeriod({
  period,
  today,
  customStartDate,
  customEndDate,
}: ResolveFinancialPeriodParams):
  ResolvedFinancialPeriod {
  const reference = startOfDay(today);

  if (period === "today") {
    const previous = addDays(
      reference,
      -1
    );

    return {
      key: period,
      current: createRange(
        reference,
        endOfDay(reference),
        "Hoje",
        false
      ),
      previous: createRange(
        previous,
        endOfDay(previous),
        "Ontem",
        true
      ),
      strategy:
        "previous_equal_interval",
    };
  }

  if (period === "week") {
    const currentStart =
      startOfWeek(reference);

    const elapsedDays = Math.floor(
      (
        reference.getTime() -
        currentStart.getTime()
      ) /
      86400000
    );

    const previousStart =
      addDays(currentStart, -7);

    const previousEnd =
      addDays(
        previousStart,
        elapsedDays
      );

    return {
      key: period,
      current: createRange(
        currentStart,
        endOfDay(reference),
        "Esta semana",
        false
      ),
      previous: createRange(
        previousStart,
        endOfDay(previousEnd),
        "Mesmo intervalo da semana passada",
        false
      ),
      strategy:
        "previous_equal_interval",
    };
  }

  if (period === "weekPrev") {
    const currentStart =
      addDays(
        startOfWeek(reference),
        -7
      );

    const currentEnd =
      endOfWeek(currentStart);

    const previousStart =
      addDays(currentStart, -7);

    return {
      key: period,
      current: createRange(
        currentStart,
        currentEnd,
        "Semana passada",
        true
      ),
      previous: createRange(
        previousStart,
        endOfWeek(previousStart),
        "Semana retrasada",
        true
      ),
      strategy:
        "previous_complete_period",
    };
  }

  if (period === "month") {
    const currentStart =
      new Date(
        reference.getFullYear(),
        reference.getMonth(),
        1
      );

    const previousStart =
      new Date(
        reference.getFullYear(),
        reference.getMonth() - 1,
        1
      );

    const previousMonthEnd =
      new Date(
        reference.getFullYear(),
        reference.getMonth(),
        0
      );

    const comparisonDay =
      Math.min(
        reference.getDate(),
        previousMonthEnd.getDate()
      );

    const previousEnd =
      new Date(
        previousStart.getFullYear(),
        previousStart.getMonth(),
        comparisonDay
      );

    return {
      key: period,
      current: createRange(
        currentStart,
        endOfDay(reference),
        "Este mês",
        false
      ),
      previous: createRange(
        previousStart,
        endOfDay(previousEnd),
        `Mesmo intervalo de ${
          monthLabel(previousStart)
        }`,
        false
      ),
      strategy:
        "previous_equal_interval",
    };
  }

  if (period === "monthPrev") {
    const currentStart =
      new Date(
        reference.getFullYear(),
        reference.getMonth() - 1,
        1
      );

    const currentEnd =
      new Date(
        reference.getFullYear(),
        reference.getMonth(),
        0
      );

    const previousStart =
      new Date(
        currentStart.getFullYear(),
        currentStart.getMonth() - 1,
        1
      );

    const previousEnd =
      new Date(
        currentStart.getFullYear(),
        currentStart.getMonth(),
        0
      );

    return {
      key: period,
      current: createRange(
        currentStart,
        endOfDay(currentEnd),
        monthLabel(currentStart),
        true
      ),
      previous: createRange(
        previousStart,
        endOfDay(previousEnd),
        monthLabel(previousStart),
        true
      ),
      strategy:
        "previous_complete_period",
    };
  }

  if (period === "year") {
    const currentStart =
      new Date(
        reference.getFullYear(),
        0,
        1
      );

    const previousStart =
      new Date(
        reference.getFullYear() - 1,
        0,
        1
      );

    const previousEnd =
      new Date(
        reference.getFullYear() - 1,
        reference.getMonth(),
        reference.getDate()
      );

    return {
      key: period,
      current: createRange(
        currentStart,
        endOfDay(reference),
        "Este ano",
        false
      ),
      previous: createRange(
        previousStart,
        endOfDay(previousEnd),
        `Mesmo intervalo de ${
          reference.getFullYear() - 1
        }`,
        false
      ),
      strategy:
        "same_interval_previous_year",
    };
  }

  if (period === "lastYear") {
    const currentYear =
      reference.getFullYear() - 1;

    const previousYear =
      currentYear - 1;

    return {
      key: period,
      current: createRange(
        new Date(currentYear, 0, 1),
        endOfDay(
          new Date(
            currentYear,
            11,
            31
          )
        ),
        String(currentYear),
        true
      ),
      previous: createRange(
        new Date(previousYear, 0, 1),
        endOfDay(
          new Date(
            previousYear,
            11,
            31
          )
        ),
        String(previousYear),
        true
      ),
      strategy:
        "previous_complete_period",
    };
  }

  if (period === "custom") {
    if (
      !customStartDate ||
      !customEndDate
    ) {
      throw new Error(
        "Período personalizado incompleto."
      );
    }

    const start =
      parseDateKey(customStartDate);

    const end =
      parseDateKey(customEndDate);

    if (
      start.getTime() >
      end.getTime()
    ) {
      throw new Error(
        "A data inicial não pode ser maior que a data final."
      );
    }

    return {
      key: period,
      current: createRange(
        start,
        endOfDay(end),
        `${dayLabel(start)} a ${
          dayLabel(end)
        }`,
        end.getTime() <
          reference.getTime()
      ),
      previous: null,
      strategy: "none",
    };
  }

  return {
    key: period,
    current: createRange(
      new Date(1970, 0, 1),
      endOfDay(reference),
      "Todo o período",
      false
    ),
    previous: null,
    strategy: "none",
  };
}
