(function(){
  "use strict";

  var state = { n: 2, mode: "presupuesto" };

  var outcomesEl   = document.getElementById("outcomes");
  var breakdownEl  = document.getElementById("breakdownBody");
  var totalsEl     = document.getElementById("totals");
  var stampEl      = document.getElementById("stamp");
  var probLineEl   = document.getElementById("probLine");
  var budgetInput  = document.getElementById("budgetInput");
  var budgetLabel  = document.getElementById("budgetLabel");
  var tabs         = document.querySelectorAll(".tabs button");
  var modeRadios   = document.querySelectorAll('input[name="mode"]');

  var cop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
  var pct = function(x){ return (x * 100).toLocaleString("es-CO", { maximumFractionDigits: 2, minimumFractionDigits: 2 }) + "%"; };

  function buildOutcomeRows(n){
    outcomesEl.innerHTML = "";
    for (var i = 1; i <= n; i++){
      var wrap = document.createElement("div");
      wrap.className = "outcome";
      wrap.innerHTML =
        '<div class="idx">Resultado ' + i + '</div>' +
        '<div class="field-pair">' +
          '<div class="field">' +
            '<label for="casa' + i + '">Casa de apuestas</label>' +
            '<input id="casa' + i + '" type="text" placeholder="Ej. Wplay, Rushbet, Betplay" data-role="casa">' +
          '</div>' +
          '<div class="field">' +
            '<label for="cuota' + i + '">Cuota</label>' +
            '<input id="cuota' + i + '" type="number" step="0.01" min="1.01" placeholder="2.10" data-role="cuota">' +
          '</div>' +
        '</div>';
      outcomesEl.appendChild(wrap);
    }
    outcomesEl.querySelectorAll('[data-role="cuota"]').forEach(function(inp){
      inp.addEventListener("input", recalc);
    });
    outcomesEl.querySelectorAll('[data-role="casa"]').forEach(function(inp){
      inp.addEventListener("input", recalc);
    });
  }

  function getOdds(){
    var inputs = outcomesEl.querySelectorAll('[data-role="cuota"]');
    var odds = [];
    inputs.forEach(function(inp){
      var v = parseFloat(inp.value);
      odds.push(isFinite(v) && v > 1 ? v : null);
    });
    return odds;
  }

  function getCasas(){
    var inputs = outcomesEl.querySelectorAll('[data-role="casa"]');
    var casas = [];
    inputs.forEach(function(inp){ casas.push(inp.value.trim()); });
    return casas;
  }

  function parseBudget(){
    var raw = (budgetInput.value || "").replace(/[^\d]/g, "");
    var v = parseInt(raw, 10);
    return isFinite(v) && v > 0 ? v : 0;
  }

  function setStamp(kind, text){
    stampEl.className = "stamp show " + kind;
    stampEl.textContent = text;
    // restart animation reliably
    void stampEl.offsetWidth;
    stampEl.classList.remove("show");
    void stampEl.offsetWidth;
    stampEl.classList.add("show");
  }

  function recalc(){
    var odds = getOdds();
    var casas = getCasas();
    var complete = odds.every(function(o){ return o !== null; });

    breakdownEl.innerHTML = "";
    totalsEl.innerHTML = "";

    if (!complete){
      probLineEl.textContent = "Probabilidad implícita: ingrese todas las cuotas";
      stampEl.className = "stamp";
      stampEl.textContent = "—";
      return;
    }

    var probSum = odds.reduce(function(s, o){ return s + (1 / o); }, 0);
    var isSurebet = probSum < 1;
    probLineEl.textContent = "Probabilidad implícita total: " + pct(probSum);

    setStamp(isSurebet ? "ok" : "bad", isSurebet ? "Surebet confirmado" : "No hay surebet");

    var budget = parseBudget();
    var totalStake, profit;

    if (state.mode === "presupuesto"){
      totalStake = budget;
      profit = isSurebet ? (totalStake * (1 / probSum - 1)) : (totalStake * (1 / probSum - 1));
    } else {
      var desiredProfit = budget;
      if (isSurebet){
        totalStake = desiredProfit * probSum / (1 - probSum);
      } else {
        totalStake = null;
      }
      profit = desiredProfit;
    }

    if (totalStake === null){
      var warn = document.createElement("tr");
      warn.innerHTML = '<td colspan="3" style="padding-top:8px;color:var(--stamp-red);">Con estas cuotas no existe combinación posible: la suma de probabilidades supera 100%.</td>';
      breakdownEl.appendChild(warn);
      return;
    }

    odds.forEach(function(o, i){
      var stake = totalStake / (o * probSum);
      var tr = document.createElement("tr");
      var casaName = casas[i] ? casas[i] : ("Resultado " + (i + 1));
      tr.innerHTML =
        "<td>" + casaName + "</td>" +
        "<td>" + o.toFixed(2) + "</td>" +
        "<td>" + cop.format(stake) + "</td>";
      breakdownEl.appendChild(tr);
    });

    var roi = totalStake > 0 ? (profit / totalStake) * 100 : 0;

    totalsEl.innerHTML =
      '<div class="line"><span class="lbl">Total apostado</span><span>' + cop.format(totalStake) + '</span></div>' +
      '<div class="line big"><span class="lbl">Ganancia garantizada</span><span class="' + (profit >= 0 ? "pos" : "neg") + '">' + cop.format(profit) + '</span></div>' +
      '<div class="line"><span class="lbl">Rentabilidad</span><span>' + roi.toFixed(2) + '%</span></div>';
  }

  tabs.forEach(function(btn){
    btn.addEventListener("click", function(){
      tabs.forEach(function(b){ b.classList.remove("active"); b.setAttribute("aria-selected", "false"); });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      state.n = parseInt(btn.getAttribute("data-n"), 10);
      buildOutcomeRows(state.n);
      recalc();
    });
  });

  modeRadios.forEach(function(r){
    r.addEventListener("change", function(){
      state.mode = r.value;
      budgetLabel.textContent = state.mode === "presupuesto" ? "Presupuesto total a repartir" : "Ganancia deseada";
      recalc();
    });
  });

  budgetInput.addEventListener("input", recalc);

  function stampTicketMeta(){
    var id = "TCK-" + Math.floor(100000 + Math.random() * 900000);
    document.getElementById("ticketId").textContent = id;
    var now = new Date();
    document.getElementById("ticketTime").textContent = now.toLocaleString("es-CO", {
      day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
    });
  }

  // init
  buildOutcomeRows(state.n);
  document.getElementById("cuota1").value = "4.40";
  document.getElementById("cuota2").value = "1.30";
  stampTicketMeta();
  recalc();
})();
