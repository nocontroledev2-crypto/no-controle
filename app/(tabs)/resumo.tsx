import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
  Platform,
} from "react-native";
import { usePeriod } from "../context/periodContext";
import { openAndroidCustomPeriod } from "../helpers/androidCustomPeriod";
import { usePrivacy } from "../context/privacyContext";

import AuthRequiredCard from "../components/AuthRequiredCard";
import { getCurrentUser } from "../services/authService";
import { getAllExpenses, type Expense } from "../storage/expenseStorage";
import { FinancialInsightsView } from "../components/financial-insights/FinancialInsightsView";
import { runExpenseFinancialInsights } from "../features/financial-insights/expenseInsightsIntegration";

function parseDateSafe(dateStr: string) {
  const [ano, mes, dia] = dateStr.split("-");
  return new Date(Number(ano), Number(mes) - 1, Number(dia));
}

function getStartOfWeek(date: Date) {
  const d = new Date(date);
  const day = d.getDay(); // domingo = 0
  const diff = day === 0 ? -6 : 1 - day; // segunda-feira como início
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getEndOfWeek(date: Date) {
  const start = getStartOfWeek(date);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return end;
}

/* =============================== */

type Period =
  | "today"
  | "week"
  | "weekPrev"
  | "month"
  | "monthPrev"
  | "year"
  | "lastYear"
  | "all"
  | "custom";


/* =============================== */

export default function Resumo() {
  const router = useRouter();
  const {
    ocultarValores,
    alternarPrivacidade,
    formatarValorVisivel: formatarValorGlobal,
    formatarPercentualVisivel,
  } = usePrivacy();


  const {
    period,
    customStartDate,
    customEndDate,
    setPeriod,
    setCustomPeriod,
  } = usePeriod();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [usuarioLogado, setUsuarioLogado] = useState<boolean | null>(null);
  const [menuAberto, setMenuAberto] = useState(false);
  const [insightsView, setInsightsView] = useState<"discoveries" | "compare">("discoveries");
  const [mostrarDetalhes, setMostrarDetalhes] = useState(false);
  



  /* ✅ CALENDÁRIO */
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());

    const startDate = customStartDate
      ? parseDateSafe(customStartDate)
      : null;
    const endDate = customEndDate
      ? parseDateSafe(customEndDate)
      : null;
    const [selectingStart, setSelectingStart] = useState(true);
    const [startDateInput, setStartDateInput] = useState("");
    const [endDateInput, setEndDateInput] = useState("");
    

    const now = new Date();
    const { width } = useWindowDimensions();
    const isMobile = width < 480;

  const financialInsights2 = useMemo(
    () => runExpenseFinancialInsights({
      expenses,
      period,
      today: new Date(),
      customStartDate,
      customEndDate,
      insightLimit: 4,
    }),
    [expenses, period, customStartDate, customEndDate]
  );

  
   useFocusEffect(
  useCallback(() => {
    async function load() {
  const user = await getCurrentUser();

  if (!user) {
    setUsuarioLogado(false);
    setExpenses([]);
    return;
  }

  setUsuarioLogado(true);

  const data = await getAllExpenses();

const normalizedData = (data || []).map((item: any) => {
  const safeValue = Number(item.valor);

  return {
    ...item,
    valor: Number.isFinite(safeValue) ? safeValue : 0,
  };
});

setExpenses(normalizedData);
    }

    load();
  }, [])
);

  const mostrarComparacao =
    period !== "custom" && period !== "all";


  /* ===========================
     FILTRO ATUAL
  ============================ */

  const filtered = useMemo(() => {
    return expenses.filter((e) => {
        const d = parseDateSafe(e.data);
        d.setHours(0, 0, 0, 0);
        d.setHours(0, 0, 0, 0);

      

      if (period === "today") {
  return (
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear()
  );
}


      if (period === "week") {
        const start = getStartOfWeek(now);
        const end = getEndOfWeek(now);

        return d >= start && d <= end;
       }

        if (period === "weekPrev") {
        const weekReference = new Date(now);
        weekReference.setDate(now.getDate() - 7);

        const start = getStartOfWeek(weekReference);
        const end = getEndOfWeek(weekReference);

        return d >= start && d <= end;
         }

      if (period === "month") {
        return (
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear()
        );
      }

      if (period === "monthPrev") {
        return (
          d.getMonth() === now.getMonth() - 1 &&
          d.getFullYear() === now.getFullYear()
        );
      }

      if (period === "year") {
        return d.getFullYear() === now.getFullYear();
      }

      if (period === "lastYear") {
        return d.getFullYear() === now.getFullYear() - 1;
      }
      if (period === "all") return true;
      if (period === "custom") {
      if (!startDate || !endDate) return false;  
       const dNormalized = new Date(d.getFullYear(), d.getMonth(), d.getDate());
       const start = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
      // ⬇️ AQUI ESTÁ A CORREÇÃO PRINCIPAL
       const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 23, 59, 59);
       return dNormalized >= start && dNormalized <= end;
     }
      return false;
    });
    }, [expenses, period, startDate, endDate]);
  /* ===========================
     PERÍODO ANTERIOR
  ============================ */
  const previousFiltered = useMemo(() => {
    return expenses.filter((e) => {
      const d = parseDateSafe(e.data);
     if (period === "today") {
  const ontem = new Date(now);
  ontem.setDate(now.getDate() - 1);

  return (
    d.getDate() === ontem.getDate() &&
    d.getMonth() === ontem.getMonth() &&
    d.getFullYear() === ontem.getFullYear()
  );
}


      if (period === "week") {
  const weekReference = new Date(now);
  weekReference.setDate(now.getDate() - 7);

  const start = getStartOfWeek(weekReference);
  const end = getEndOfWeek(weekReference);

  return d >= start && d <= end;
}

      if (period === "month") {
        return (
          d.getMonth() === now.getMonth() - 1 &&
          d.getFullYear() === now.getFullYear()
        );
      }

      if (period === "year") {
        return d.getFullYear() === now.getFullYear() - 1;
      }

      return false;
    });
  }, [expenses, period]);

  /* ===========================
     CÁLCULOS
  ============================ */

  const total = filtered.reduce((s, e) => s + e.valor, 0);
  const previousTotal = previousFiltered.reduce(
    (s, e) => s + e.valor,
    0
  );

  const diffTotal = total - previousTotal;

  const dias = new Set(filtered.map((e) => e.data)).size;
  const media = dias > 0 ? total / dias : 0;
  const previousDias = new Set(  previousFiltered.map((e) => e.data)).size;
  const previousMedia =
  previousDias > 0 ? previousTotal / previousDias : 0;

  /* ✅ VARIAÇÃO */
  let percentual = 0;
  if (previousTotal > 0) {
    percentual = (diffTotal / previousTotal) * 100;
  }

  let textoVariacao = "";
  if (previousTotal > 0) {
    if (percentual > 0) {
      textoVariacao = `📈 Seu gasto aumentou ${percentual.toFixed(
        0
      )}%`;
    } else if (percentual < 0) {
      textoVariacao = `✅ Seu gasto diminuiu ${Math.abs(
        percentual
      ).toFixed(0)}%`;
    }
  }

  /* ===========================
     TOPS
  ============================ */

  const porCategoria: Record<string, number> = {};
  filtered.forEach((e) => {
    porCategoria[e.categoria] =
      (porCategoria[e.categoria] || 0) + e.valor;
  });

  const topCategorias = Object.entries(porCategoria)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

   function getPercentualCategoria(valor: number) {
  if (total <= 0) return 0;

  return (valor / total) * 100;
}

  const topGastos = [...filtered]
    .sort((a, b) => b.valor - a.valor)
    .slice(0, 3);


    function getInsightHoje() {
  const quantidade = filtered.length;

  if (quantidade === 0) {
    return {
      principal: "Nenhum gasto registrado hoje ainda.",
      detalhe: "Quando registrar, seu painel vai mostrar os destaques do dia.",
    };
  }



  const categoriaPrincipal = topCategorias[0]?.[0];
  const valorCategoriaPrincipal = topCategorias[0]?.[1] || 0;
  const maiorGasto = topGastos[0];

  if (quantidade === 1) {
    return {
      principal: "Primeiro registro de hoje.",
      detalhe: categoriaPrincipal
        ? `Você começou o dia com ${categoriaPrincipal}: ${formatarValorGlobal(total)}.`
        : `Valor registrado: ${formatarValorGlobal(total)}.`,
    };
  }

  if (categoriaPrincipal && maiorGasto) {
    return {
      principal: `Hoje você registrou ${quantidade} gastos.`,
      detalhe: `Categoria em destaque: ${categoriaPrincipal} (${formatarValorGlobal(
        valorCategoriaPrincipal
      )}). Maior gasto: ${formatarValorGlobal(maiorGasto.valor)}.`,
    };
  }

  return {
    principal: `Hoje você registrou ${quantidade} gastos.`,
    detalhe: `Total do dia até agora: ${formatarValorGlobal(total)}.`,
  };
}

    function aplicarPeriodoPersonalizado() {
  if (!startDateInput || !endDateInput) {
    alert("Selecione a data inicial e a data final.");
    return;
  }

  const start = parseDateSafe(startDateInput);
  const end = parseDateSafe(endDateInput);

  if (start.getTime() > end.getTime()) {
    alert("A data inicial não pode ser maior que a data final.");
    return;
  }

  setCustomPeriod(startDateInput, endDateInput);
  setShowCalendar(false);
}

function cancelarPeriodoPersonalizado() {
  setShowCalendar(false);
  setStartDateInput("");
  setEndDateInput("");
}

async function selecionarPeriodoPersonalizadoAndroid() {
  const result = await openAndroidCustomPeriod(
    customStartDate,
    customEndDate
  );

  if (!result) {
    return;
  }

  const start = parseDateSafe(result.startDate);
  const end = parseDateSafe(result.endDate);

  if (start.getTime() > end.getTime()) {
    alert("A data inicial n\u00e3o pode ser maior que a data final.");
    return;
  }

  setCustomPeriod(result.startDate, result.endDate);
}

  /* ============================ */
if (usuarioLogado === false) {
  return (
    <View style={[styles.container, isMobile && styles.containerMobile]}>
      <View style={styles.headerRow}>
  <Text style={styles.title}>Enxergaí</Text>

  <TouchableOpacity
    onPress={alternarPrivacidade}
  >
    <Text style={styles.eyeButton}>
      {ocultarValores ? "🙈" : "👁️"}
    </Text>
  </TouchableOpacity>
</View>
      <AuthRequiredCard />
    </View>
  );
}

  return (
  <View style={[styles.container, isMobile && styles.containerMobile]}>

      <View style={styles.headerRow}>
  <Text style={styles.title}>Enxergaí</Text>

  <TouchableOpacity
    onPress={alternarPrivacidade}
  >
    <Text style={styles.eyeButton}>
      {ocultarValores ? "🙈" : "👁️"}
    </Text>
  </TouchableOpacity>
</View>

      {/* ✅ SELECTOR */}
      <TouchableOpacity
        style={styles.periodBox}
        onPress={() => setMenuAberto(!menuAberto)}
      >
        <Text style={styles.periodText}>
          📅 {labelPeriod(period)} ▼
        </Text>

       {period === "custom" && startDate && (
  <Text style={{ textAlign: "center", color: "#666" }}>
    Início: {startDate.toLocaleDateString("pt-BR")}
  </Text>
)}

{period === "custom" && endDate && (
  <Text style={{ textAlign: "center", color: "#666" }}>
    Fim: {endDate.toLocaleDateString("pt-BR")}
  </Text>
)}









     
      </TouchableOpacity>

      {menuAberto && (
        <View style={styles.menu}>
          {[
            ["Hoje", "today"],
            ["Esta semana", "week"],
            ["Semana passada", "weekPrev"],
            ["Este mês", "month"],
            ["Mês passado", "monthPrev"],
            ["Este ano", "year"],
            ["Ano passado", "lastYear"],
            ["Desde o início", "all"],
            ["Personalizado", "custom"],
          ].map(([label, value]) => (
            <TouchableOpacity
              key={value}
              
             onPress={() => {

  if (value === "custom") {
    setMenuAberto(false);

    if (Platform.OS === "android") {
      void selecionarPeriodoPersonalizadoAndroid();
      return;
    }

    setStartDateInput(customStartDate ?? "");
    setEndDateInput(customEndDate ?? "");
    setShowCalendar(true);
  }
  
  
  else {
    setPeriod(value as Period);
    setMenuAberto(false);
  }
}}

            >
              <Text style={styles.menuItem}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* ✅ CALENDÁRIO */}
      {Platform.OS === "web" && showCalendar && (
        <View style={styles.calendarBox}>
          <Text style={styles.calendarTitle}>
            Selecione o intervalo personalizado
          </Text>

          <Text style={styles.calendarLabel}>Data inicial</Text>
          <input
            type="date"
            value={startDateInput}
            onChange={(e: any) => setStartDateInput(e.target.value)}
            style={
              {
                width: 220,
                maxWidth: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #D9DDE3",
                backgroundColor: "#FFF",
                color: "#333",
                fontSize: "14px",
                boxSizing: "border-box",
                marginBottom: 10,
              } as any
            }
          />

          <Text style={styles.calendarLabel}>Data final</Text>
          <input
            type="date"
            value={endDateInput}
            onChange={(e: any) => setEndDateInput(e.target.value)}
            style={
              {
                width: 220,
                maxWidth: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #D9DDE3",
                backgroundColor: "#FFF",
                color: "#333",
                fontSize: "14px",
                boxSizing: "border-box",
              } as any
            }
          />

          <View style={styles.calendarActions}>
            <TouchableOpacity
              style={styles.calendarButton}
              onPress={aplicarPeriodoPersonalizado}
            >
              <Text style={styles.calendarButtonText}>Aplicar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.calendarButton}
              onPress={cancelarPeriodoPersonalizado}
            >
              <Text style={styles.calendarButtonText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    

      {/* ✅ CARDS */}
      
      <ScrollView
       style={styles.contentScroll}
       contentContainerStyle={styles.contentScrollContainer}
       showsVerticalScrollIndicator={false}
       >

      <FinancialInsightsView
        result={financialInsights2}
        mode={insightsView}
        onModeChange={setInsightsView}
        privacyEnabled={ocultarValores}
        formatMoney={formatarValorGlobal}
        formatPercentage={formatarPercentualVisivel}
        protectText={(text) => ocultarValores
          ? text.replace(/R\$\s*[\d.]+,\d{2}/g, formatarValorGlobal(0))
                .replace(/\d+(?:[.,]\d+)?%/g, formatarPercentualVisivel(0))
          : text}
      />

      <View style={styles.row}>
      
      
      <Card
  title="💰Total gasto"
  value={formatarValorGlobal(total)}
  style={styles.cardInRow}
  onPress={() =>
    router.push({
      pathname: "/evolucao-total",
      params: {
        period: period,
      },
    })
  }
/>


        {period === "today" ? (
  <Card title="🧭 Hoje em foco" style={styles.cardInRow}>
    <Text style={styles.insightMain}>
      {getInsightHoje().principal}
    </Text>

    <Text style={styles.insightDetail}>
      {getInsightHoje().detalhe}
    </Text>
  </Card>
) : (
  <Card
  title="📊 Média diária"
  value={formatarValorGlobal(media)}
  style={styles.cardInRow}
/>
)}
      </View>


      <TouchableOpacity
        onPress={() => setMostrarDetalhes(!mostrarDetalhes)}
        accessibilityRole="button"
        accessibilityState={{ expanded: mostrarDetalhes }}
        style={{ padding: 14, alignItems: "center" }}
      >
        <Text style={{ color: "#0A8F55", fontWeight: "700" }}>
          {mostrarDetalhes ? "Ver menos detalhes ▲" : "Ver mais detalhes ▼"}
        </Text>
      </TouchableOpacity>

      {mostrarDetalhes && (
      <View>
       {mostrarComparacao && (
  <Card title="📈 Comparativo">
    <Text
      style={[
        styles.comparativoPrincipal,
        {
          color:
            diffTotal > 0
              ? "#D9534F"
              : diffTotal < 0
              ? "#0A8F55"
              : "#666",
        },
      ]}
    >
      {previousTotal === 0
        ? "Sem dados do período anterior."
        : diffTotal === 0
        ? "Mesmo valor do período anterior."
        : diffTotal > 0
        ? `⚠️ Você gastou ${formatarValorGlobal(diffTotal)} a mais`
        : `✅ Você gastou ${formatarValorGlobal(
            Math.abs(diffTotal)
          )} a menos`}
    </Text>

    {textoVariacao && (
      <Text style={styles.comparativoSecundario}>
        {ocultarValores
          ? textoVariacao.replace(
              /\d+(?:[.,]\d+)?%/g,
              formatarPercentualVisivel(0)
            )
          : textoVariacao}
      </Text>
    )}
  </Card>
)}


      <View style={[styles.row, isMobile && styles.rowMobileStack]}>
        
        <Card
  style={[styles.cardInRow, isMobile && styles.cardFullWidth]}
  title={`🔥 Top ${topGastos.length} ${ topGastos.length <= 1 ? "maior gasto" : "maiores gastos"
  }`}>  {topGastos.length === 0 ? (
    <Text style={styles.subText}>Nenhum gasto registrado</Text>
  ) : (
    topGastos.map((e, i) => (
      <Text key={e.id}>
        {i + 1}. {formatarValorGlobal(e.valor)} — {e.categoria}
      </Text>
    ))
  )}
</Card>

        <Card
  style={[styles.cardInRow, isMobile && styles.cardFullWidth]}
  title={`🏷️ Top ${topCategorias.length} ${topCategorias.length <= 1 ? "categoria" : "categorias"
  }`}

>
  {topCategorias.length === 0 ? (
    <Text style={styles.subText}>
      Nenhuma categoria registrada
    </Text>
  ) : (
    topCategorias.map(([cat, val]) => (
  <Text key={cat}>
    • {cat} — {formatarValorGlobal(val)} (
    {formatarPercentualVisivel(
      getPercentualCategoria(val)
    )})
  </Text>
))
  )}
</Card>
      </View>


     {period !== "weekPrev" &&
 period !== "monthPrev" &&
 period !== "lastYear" &&
 period !== "custom" && (

 
  <Card
  title="🔒 Aprendendo seus hábitos..."
  style={isMobile ? styles.insightCardMobile : styles.insightCard}
>
  
  <Text style={styles.learningText}>
  As projeções inteligentes serão liberadas após:
</Text>

  <Text style={styles.learningItem}>
    ✅ 3 meses de histórico
  </Text>

  <Text style={styles.learningItem}>
    ✅ 12 registros lançados
  </Text>

  <Text style={styles.learningItem}>
    ✅ 3 categorias utilizadas
  </Text>


</Card>


)}

      </View>
      )}
</ScrollView>
</View>
);
}

     

/* =============================== */

function Card({ title, value, children, onPress, style }: any) {
  const Container = onPress ? TouchableOpacity : View;

  return (
    <Container
      style={[
        styles.card,
        onPress && styles.cardClickable,
        style,
      ]}
      {...(onPress ? { onPress, activeOpacity: 0.8 } : {})}
    >
      
    <View style={styles.cardHeader}>
  <Text style={styles.cardTitle}>{title}</Text>
</View>

{value && <Text style={styles.cardValue}>{value}</Text>}

{onPress && (
  <View style={styles.cardActionContainer}>
    <View style={styles.cardActionHint}>
      <Text style={styles.cardActionHintText}>
        Ver evolução ›
      </Text>
    </View>
  </View>
)}

{children}
</Container>
  );
}

function labelPeriod(p: Period) {
  switch (p) {
    case "today":
      return "Hoje";
    case "week":
      return "Esta semana";
    case "weekPrev":
      return "Semana passada";
    case "month":
      return "Este mês";
    case "monthPrev":
      return "Mês passado";
    case "year":
      return "Este ano";
    case "lastYear":
      return "Ano passado";
    case "all":
      return "Desde o início";
    case "custom":
      return "Personalizado";
  }
}

/* =============================== */

const styles = StyleSheet.create({
  container: {
  flex: 1,
  padding: 16,
  backgroundColor: "#F7F8FA",
},

containerMobile: {
  paddingHorizontal: 12,
  paddingTop: 14,
},

  title: {
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center",
    color: "#0A8F55",
  },

  periodBox: { alignItems: "center", marginVertical: 10 },

  periodText: { color: "#555" },

  menu: {
    position: "absolute",
    top: 80,
    alignSelf: "center",
    width: 220,
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 12,
    elevation: 6,
    zIndex: 10,
  },

  menuItem: { paddingVertical: 8 },

  row: {
  flexDirection: "row",
  gap: 10,
},

rowMobileStack: {
  flexDirection: "column",
  gap: 0,
},

  card: {
  backgroundColor: "#FFF",
  padding: 16,
  borderRadius: 12,
  marginBottom: 12,
},

cardInRow: {
  flex: 1,
},

cardFullWidth: {
  width: "100%",
},

insightCard: {
  width: "100%",
  minHeight: 0,
},

  cardTitle: { fontSize: 14, color: "#666" },

  cardValue: {
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 4,
  },

  subText: {
    marginTop: 6,
    fontSize: 12,
    color: "#888",
  },
  calendarBox: {
  backgroundColor: "#FFF",
  borderRadius: 12,
  padding: 12,
  marginTop: 12,
  borderWidth: 0.5,
  borderColor: "#eee",
  alignItems: "flex-start",
},

calendarLabel: {
  fontSize: 13,
  color: "#555",
  marginBottom: 6,
},

calendarTitle: {
  fontSize: 14,
  fontWeight: "600",
  color: "#333",
  marginBottom: 10,
},

calendarActions: {
  flexDirection: "row",
  gap: 10,
  marginTop: 14,
},

calendarButton: {
  backgroundColor: "#FFF",
  borderWidth: 0.5,
  borderColor: "#eee",
  borderRadius: 10,
  paddingVertical: 8,
  paddingHorizontal: 12,
},

calendarButtonText: {
  fontSize: 13,
  color: "#555",
  fontWeight: "600",
},

insightMain: {
  fontSize: 15,
  fontWeight: "700",
  color: "#333",
  marginTop: 6,
},

insightDetail: {
  fontSize: 12,
  color: "#777",
  marginTop: 6,
  lineHeight: 16,
},

contentScroll: {
  flex: 1,
},

contentScrollContainer: {
  paddingBottom: 80,
},

insightCardMobile: {
  width: "100%",
  padding: 14,
  marginBottom: 10,
},

insightValueMobile: {
  fontSize: 18,
  marginTop: 4,
},

cardClickable: {
  borderWidth: 1,
  borderColor: "#CFE8DB",
},

cardHeader: {
  marginBottom: 4,
},

cardActionHint: {
  backgroundColor: "#F0FAF5",
  borderWidth: 0.5,
  borderColor: "#BFE7D2",
  borderRadius: 999,
  paddingVertical: 4,
  paddingHorizontal: 8,
  marginLeft: 8,
},

cardActionHintText: {
  fontSize: 11,
  color: "#0A8F55",
  fontWeight: "700",
},

cardActionContainer: {
  marginTop: 10,
  alignItems: "flex-start",
},

comparativoPrincipal: {
  fontSize: 15,
  fontWeight: "700",
  marginTop: 4,
},

comparativoSecundario: {
  fontSize: 13,
  color: "#666",
  marginTop: 8,
},

learningText: {
  fontSize: 13,
  color: "#555",
  lineHeight: 18,
  marginBottom: 8,
},

learningItem: {
  fontSize: 14,
  color: "#333",
  marginBottom: 6,
},
headerRow: {
  flexDirection: "row",
  justifyContent: "center",
  alignItems: "center",
  gap: 10,
},

eyeButton: {
  fontSize: 20,
},

});
