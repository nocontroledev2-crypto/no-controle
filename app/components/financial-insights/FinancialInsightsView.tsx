import React from "react";
import {
 Text,
 TouchableOpacity,
 View,
} from "react-native";

import type {
 FinancialInsightsViewProps,
} from "./financialInsightsViewTypes";

import {
 financialInsightsStyles as styles,
} from "./financialInsightsStyles";

function comparisonBarWidth(value: number, maximum: number): `${number}%` {
 if (!Number.isFinite(value) || !Number.isFinite(maximum) || maximum <= 0) {
 return "0%";
 }
 const percentage = Math.max(0, Math.min(100, (value / maximum) * 100));
 return `${percentage}%`;
}

export function FinancialInsightsView({
 privacyEnabled,
 result,
 protectText,
 mode,
 formatMoney,
 formatPercentage,
 onModeChange,
}: FinancialInsightsViewProps) {
 const comparison = result.comparison;
 const allRecords = comparison.allRecords;
 const previousPeriod = comparison.previousPeriod;
 const decrease = allRecords?.largestDecrease ?? null;
 const increase = allRecords?.largestIncrease ?? null;
 const unchanged = allRecords?.unchanged[0] ?? null;
 return (
 <View style={styles.insight2Experience}>
 <View style={styles.insight2CompareTabs}>
 {(["discoveries", "compare"] as const).map(
 (item) => (
 <TouchableOpacity
 key={item}
 accessibilityRole="tab"
 accessibilityState={{
 selected: mode === item,
 }}
 onPress={() => onModeChange(item)}
 style={[
 styles.insight2CompareTab,
 mode === item &&
 styles.insight2CompareTabActive,
 ]}
 >
 <Text
 style={[
 styles.insight2CompareTabText,
 mode === item &&
 styles.insight2CompareTabTextActive,
 ]}
 >
 {item === "discoveries"
 ? "Descobertas"
 : "Comparar"}
 </Text>
 </TouchableOpacity>
 )
 )}
 </View>
 {mode === "discoveries" ? (
 <View style={styles.insight2List}>
 {result.comparison.comparable && result.comparison.previousPeriod ? (
 <View style={styles.insight2PeriodBadge}>
 <Text style={styles.insight2PeriodCaption}>
 Comparando
 </Text>
 <Text style={styles.insight2PeriodLabel}>
 {result.comparison.currentPeriod.label} × {result.comparison.previousPeriod.label}
 </Text>
 </View>
 ) : null}
 {result.insights.length === 0 ? (
 <View style={styles.insight2EmptyCard}>
 <Text style={styles.insight2EmptyTitle}>
 ✨ Nenhuma descoberta segura neste período
 </Text>
 <Text style={styles.insight2Explanation}>
 Continue registrando para aumentar a base de comparação.
 </Text>
 </View>
 ) : null}
 {result.insights.map((insight, index) => (
 <View key={insight.id} style={[
 styles.insight2Card,
 index === 0 ? styles.insight2CardPrimary : styles.insight2CardSecondary,
 insight.tone === "attention" ? styles.insight2CardAttention :
 insight.tone === "planning" ? styles.insight2CardPlanning :
 insight.tone === "confirmation" ? styles.insight2CardConfirmation :
 insight.tone === "stability" ? styles.insight2CardStability :
 styles.insight2CardDiscovery,
 ]}>
 <Text style={styles.insight2Title}>
 {protectText(insight.title)}
 </Text>
 <Text style={[styles.insight2Headline, index === 0 ? styles.insight2HeadlinePrimary : styles.insight2HeadlineSecondary]}>
 {protectText(insight.headline)}
 </Text>
 <Text style={styles.insight2Explanation}>
 {protectText(insight.explanation)}
 </Text>
 {insight.nextStep ? (
 <View style={styles.insight2NextStepBox}>
 <Text style={styles.insight2NextStepLabel}>
 Próximo passo
 </Text>
 <Text style={styles.insight2NextStepText}>
 {protectText(insight.nextStep)}
 </Text>
 </View>
 ) : null}
 {insight.disclaimer ? (
 <Text style={styles.insight2Disclaimer}>
 Observação: {protectText(insight.disclaimer)}
 </Text>
 ) : null}
 </View>
 ))}
 </View>
 ) : null}
 {mode === "compare" && (
 <View style={styles.insight2List}>
 {comparison.comparable && previousPeriod ? (
 <View style={styles.insight2PeriodBadge}>
 <Text style={styles.insight2PeriodCaption}>Comparando</Text>
 <Text style={styles.insight2PeriodLabel}>
 {comparison.currentPeriod.label} × {previousPeriod.label}
 </Text>
 </View>
 ) : null}
 {(!comparison.comparable || !previousPeriod || !allRecords) ? (
 <View style={styles.insight2EmptyCard}>
 <Text style={styles.insight2EmptyTitle}>
 ✨ Comparação não disponível neste período
 </Text>
 <Text style={styles.insight2Explanation}>
 Ainda não temos uma comparação segura para o período escolhido.
 </Text>
 </View>
 ) : null}
 {comparison.comparable && previousPeriod && allRecords &&
 !decrease && !increase && !unchanged ? (
 <View style={styles.insight2EmptyCard}>
 <Text style={styles.insight2EmptyTitle}>
 ✨ Ainda não há mudanças seguras para comparar
 </Text>
 <Text style={styles.insight2Explanation}>
 Continue registrando para formar uma base comparável entre os períodos.
 </Text>
 </View>
 ) : null}
 {comparison.comparable && previousPeriod && allRecords && (decrease || increase) ? (
 <View style={styles.insight2CompareCard}>
 {[decrease, increase].map((item, index) =>
 item ? (
 <View key={item.name + index} style={styles.insight2CompareRow}>
 <Text style={styles.insight2CompareName}>
 {protectText(item.name)}
 </Text>
 <Text style={[styles.insight2CompareAmount, index === 1 && styles.insight2CompareAmountIncrease]}>
 {index === 0 ? "− " : "+ "}{formatMoney(Math.abs(item.amountDelta))}
 </Text>
 {item.percentageDelta !== null ? (
 <Text style={styles.insight2ComparePercentage}>
 {formatPercentage(Math.abs(item.percentageDelta))} {index === 0 ? "a menos" : "a mais"}
 </Text>
 ) : null}
 <View style={styles.insight2BarsBox}>
 {[
 { label: previousPeriod.label, value: item.previousAmount, current: false },
 { label: comparison.currentPeriod.label, value: item.currentAmount, current: true },
 ].map((bar) => (
 <View key={bar.label} style={styles.insight2BarItem}>
 <View style={styles.insight2BarHeader}>
 <Text style={styles.insight2BarLabel}>{bar.label}</Text>
 <Text style={styles.insight2BarValue}>{formatMoney(bar.value)}</Text>
 </View>
 <View style={styles.insight2BarTrack}>
 <View style={[
 bar.current ? styles.insight2BarFillCurrent : styles.insight2BarFillPrevious,
 { width: privacyEnabled ? "0%" : comparisonBarWidth(bar.value, Math.max(item.currentAmount, item.previousAmount)) },
 ]} />
 </View>
 </View>
 ))}
 </View>
 </View>
 ) : null
 )}
 </View>
 ) : null}
 {comparison.comparable && previousPeriod && unchanged ? (
 <View style={styles.insight2StableCard}>
 <Text style={styles.insight2StableLabel}>Ficou igual</Text>
 <Text style={styles.insight2StableName}>{protectText(unchanged.name)}</Text>
 <Text style={styles.insight2StableValue}>{formatMoney(unchanged.currentAmount)}</Text>
 <Text style={styles.insight2StableDescription}>
 O mesmo valor nos dois períodos.
 </Text>
 </View>
 ) : null}
 {comparison.comparable && previousPeriod && allRecords ? (
 <View style={styles.insight2MethodCard}>
 <Text style={styles.insight2MethodTitle}>Como comparamos</Text>
 <Text style={styles.insight2MethodText}>
 {result.period.strategy === "same_interval_previous_year"
 ? "Comparamos o ano completo com o ano anterior completo, incluindo valores realizados e programados."
 : result.period.strategy === "previous_equal_interval"
 ? "Comparamos o período completo com o período anterior completo, incluindo valores realizados e programados."
 : "Comparamos os períodos completos selecionados."}
 </Text>
 <Text style={styles.insight2MethodText}>
 Ausência de registro não significa gasto zero.
 </Text>
 </View>
 ) : null}
 </View>
 )}
 </View>
 );
}
