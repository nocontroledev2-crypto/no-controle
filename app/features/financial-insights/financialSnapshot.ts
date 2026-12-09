import {
  roundCurrency,
  roundPercentage,
} from "./moneyMath";

import type {
  FinancialPaymentMethod,
  FinancialRecord,
} from "./financialRecord";

import type {
  FinancialDateRange,
  FinancialGroup,
  FinancialSnapshot,
  FinancialSnapshotSection,
} from "./types";

type BuildFinancialSnapshotParams = {
  records: FinancialRecord[];
  period: FinancialDateRange;
  today: Date;
};

type MutableGroup = {
  amount: number;
  records: number;
};

type MutableSection = {
  total: number;
  records: number;
  dates: Set<string>;
  categories: Map<string, MutableGroup>;
  subcategories: Map<string, MutableGroup>;
  paymentMethods: Map<string, MutableGroup>;
};

const PAYMENT_METHOD_LABELS:
  Record<
    Exclude<
      FinancialPaymentMethod,
      null
    >,
    string
  > = {
    pix: "Pix",
    debit: "Débito",
    credit: "Crédito",
    cash: "Dinheiro",
    boleto: "Boleto",
    transfer: "Transferência",
    other: "Outros",
  };

function parseDateKey(
  value: string
): Date | null {
  const parts = value.split("-");

  if (parts.length !== 3) {
    return null;
  }

  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    return null;
  }

  const parsed =
    new Date(year, month - 1, day);

  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  parsed.setHours(0, 0, 0, 0);

  return parsed;
}

function formatDateKey(
  date: Date
): string {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function normalizeName(
  value: string | undefined,
  fallback: string
): {
  name: string;
  normalized: boolean;
} {
  const trimmed =
    value?.trim() ?? "";

  if (trimmed) {
    return {
      name: trimmed,
      normalized: false,
    };
  }

  return {
    name: fallback,
    normalized: true,
  };
}

function paymentMethodLabel(
  method:
    FinancialPaymentMethod |
    undefined
): string {
  if (!method) {
    return "Não informado";
  }

  return PAYMENT_METHOD_LABELS[method];
}

function createMutableSection():
  MutableSection {
  return {
    total: 0,
    records: 0,
    dates: new Set<string>(),
    categories:
      new Map<string, MutableGroup>(),
    subcategories:
      new Map<string, MutableGroup>(),
    paymentMethods:
      new Map<string, MutableGroup>(),
  };
}

function addToGroup(
  groups: Map<string, MutableGroup>,
  name: string,
  amount: number
) {
  const current =
    groups.get(name) ?? {
      amount: 0,
      records: 0,
    };

  current.amount += amount;
  current.records += 1;

  groups.set(name, current);
}

function finalizeGroups(
  groups: Map<string, MutableGroup>,
  sectionTotal: number
): FinancialGroup[] {
  return Array.from(
    groups.entries()
  )
    .map(([name, value]) => ({
      name,
      amount:
        roundCurrency(value.amount),
      records: value.records,
      share:
        sectionTotal > 0
          ? roundPercentage(
              (
                value.amount /
                sectionTotal
              ) * 100
            )
          : 0,
    }))
    .sort((a, b) => {
      if (b.amount !== a.amount) {
        return b.amount - a.amount;
      }

      return a.name.localeCompare(
        b.name,
        "pt-BR"
      );
    });
}

function finalizeSection(
  section: MutableSection
): FinancialSnapshotSection {
  const total =
    roundCurrency(section.total);

  return {
    total,
    records: section.records,
    activeDates: section.dates.size,
    byCategory: finalizeGroups(
      section.categories,
      total
    ),
    bySubcategory: finalizeGroups(
      section.subcategories,
      total
    ),
    byPaymentMethod: finalizeGroups(
      section.paymentMethods,
      total
    ),
  };
}

export function buildFinancialSnapshot({
  records,
  period,
  today,
}: BuildFinancialSnapshotParams):
  FinancialSnapshot {
  const periodStart =
    parseDateKey(period.startDate);

  const periodEnd =
    parseDateKey(period.endDate);

  if (
    !periodStart ||
    !periodEnd ||
    periodStart.getTime() >
      periodEnd.getTime()
  ) {
    throw new Error(
      "Intervalo financeiro inválido."
    );
  }

  const todayReference =
    new Date(today);

  todayReference.setHours(
    0,
    0,
    0,
    0
  );

 const allRecords =
 createMutableSection();
  const realized =
    createMutableSection();

  const scheduled =
    createMutableSection();

  const quality = {
    inputRecords: records.length,
    acceptedRecords: 0,
    outsidePeriodRecords: 0,
    invalidDateRecords: 0,
    invalidAmountRecords: 0,
    normalizedCategoryRecords: 0,
    normalizedSubcategoryRecords: 0,
  };

  for (const record of records) {
    const recordDate =
      parseDateKey(
        record.financialDate
      );

    if (!recordDate) {
      quality.invalidDateRecords += 1;
      continue;
    }

    const amount =
      Number(record.amount);

    if (
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      quality.invalidAmountRecords += 1;
      continue;
    }

    if (
      recordDate < periodStart ||
      recordDate > periodEnd
    ) {
      quality.outsidePeriodRecords += 1;
      continue;
    }

    const category =
      normalizeName(
        record.category,
        "Outros"
      );

    const subcategory =
      normalizeName(
        record.subcategory,
        "Sem detalhe"
      );

    if (category.normalized) {
      quality
        .normalizedCategoryRecords += 1;
    }

    if (subcategory.normalized) {
      quality
        .normalizedSubcategoryRecords += 1;
    }

    const target =
      recordDate > todayReference
        ? scheduled
        : realized;

 const normalizedAmount =
 roundCurrency(amount);
 allRecords.total += normalizedAmount;
 allRecords.records += 1;
 allRecords.dates.add(
 formatDateKey(recordDate)
 );
 addToGroup(
 allRecords.categories,
 category.name,
 normalizedAmount
 );
 addToGroup(
 allRecords.subcategories,
 category.name + " / " + subcategory.name,
 normalizedAmount
 );
 addToGroup(
 allRecords.paymentMethods,
 paymentMethodLabel(
 record.paymentMethod
 ),
 normalizedAmount
 );
 target.total += normalizedAmount;
    target.records += 1;
    target.dates.add(
      formatDateKey(recordDate)
    );

    addToGroup(
      target.categories,
      category.name,
      normalizedAmount
    );

    addToGroup(
      target.subcategories,
      `${category.name} / ${
        subcategory.name
      }`,
      normalizedAmount
    );

    addToGroup(
      target.paymentMethods,
      paymentMethodLabel(
        record.paymentMethod
      ),
      normalizedAmount
    );

    quality.acceptedRecords += 1;
  }

 const allRecordsFinal =
 finalizeSection(allRecords);

  const realizedFinal =
    finalizeSection(realized);

  const scheduledFinal =
    finalizeSection(scheduled);

  return {
    period,
 allRecords: allRecordsFinal,
    realized: realizedFinal,
    scheduled: scheduledFinal,
    projectedTotal:
      roundCurrency(
        realizedFinal.total +
        scheduledFinal.total
      ),
    quality,
  };
}
