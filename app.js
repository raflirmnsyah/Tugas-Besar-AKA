// 1. Algoritma Fibonacci Rekursif Naif - Kompleksitas Waktu O(2^n)
function fibRecursive(n) {
  if (n <= 1) return n;
  return fibRecursive(n - 1) + fibRecursive(n - 2);
}

// 2. Algoritma Fibonacci Iteratif - Kompleksitas Waktu O(n)
function fibIterative(n) {
  if (n <= 1) return n;
  let prev2 = 0;
  let prev1 = 1;
  for (let i = 2; i <= n; i++) {
    const current = prev1 + prev2;
    prev2 = prev1;
    prev1 = current;
  }
  return prev1;
}

// Mengukur waktu eksekusi dalam milidetik (ms) menggunakan performance.now()
function measureExecution(fn, n) {
  const start = performance.now();
  const result = fn(n);
  const end = performance.now();
  return {
    result,
    durationMs: end - start
  };
}

// Menghitung level Fibonacci Retracement (uptrend: High - (High - Low) * ratio)
function calculateRetracementLevels(high, low) {
  const diff = high - low;
  const levels = [
    { label: "0.0%", ratio: 0.0 },
    { label: "23.6%", ratio: 0.236 },
    { label: "38.2%", ratio: 0.382 },
    { label: "50.0%", ratio: 0.5 },
    { label: "61.8%", ratio: 0.618 },
    { label: "78.6%", ratio: 0.786 },
    { label: "100.0%", ratio: 1.0 }
  ];

  return levels.map((lvl) => ({
    ...lvl,
    price: high - diff * lvl.ratio
  }));
}

function renderRetracementTable(high, low) {
  const tbody = document.getElementById("fibTableBody");
  const summary = document.getElementById("fibSummary");
  const levels = calculateRetracementLevels(high, low);

  summary.innerHTML = `<strong>Rentang Harga:</strong> High = $${high.toFixed(2)} | Low = $${low.toFixed(2)} | Selisih = $${(high - low).toFixed(2)}`;
  tbody.innerHTML = levels
    .map(
      (item) => `
      <tr>
        <td>${item.label}</td>
        <td>${item.ratio.toFixed(3)}</td>
        <td>$${item.price.toFixed(2)}</td>
      </tr>
    `
    )
    .join("");
}

function appendTimeRow(n, fibVal, iterMs, recMs) {
  const tbody = document.getElementById("timeTableBody");
  const iterText = iterMs !== null ? iterMs.toFixed(4) : "-";
  const recText = recMs !== null ? recMs.toFixed(4) : "-";

  let comparisonText = "-";
  if (iterMs !== null && recMs !== null) {
    const ratio = iterMs > 0 ? (recMs / iterMs).toFixed(2) : "N/A";
    comparisonText = `Rekursif ~${ratio}x lebih lama`;
  }

  const row = document.createElement("tr");
  row.innerHTML = `
    <td>${n}</td>
    <td>${fibVal}</td>
    <td>${iterText}</td>
    <td>${recText}</td>
    <td>${comparisonText}</td>
  `;
  tbody.appendChild(row);
}

let runtimeChartInstance = null;

function renderChart(labels, iterTimes, recTimes) {
  const ctx = document.getElementById("runtimeChart").getContext("2d");
  if (runtimeChartInstance) {
    runtimeChartInstance.destroy();
  }

  runtimeChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Iteratif O(n) (ms)",
          data: iterTimes,
          borderColor: "#16a34a",
          backgroundColor: "rgba(22, 163, 74, 0.15)",
          tension: 0.25
        },
        {
          label: "Rekursif Naif O(2^n) (ms)",
          data: recTimes,
          borderColor: "#dc2626",
          backgroundColor: "rgba(220, 38, 38, 0.15)",
          tension: 0.25
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: "top" }
      },
      scales: {
        x: { title: { display: true, text: "Input Size (n)" } },
        y: { title: { display: true, text: "Running Time (ms)" }, beginAtZero: true }
      }
    }
  });
}

// Parse CSV dari Kaggle / Yahoo Finance untuk mencari High tertinggi dan Low terendah
document.getElementById("csvFile").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const lines = e.target.result.trim().split(/\r?\n/);
    if (lines.length < 2) return;

    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const highIdx = headers.indexOf("high");
    const lowIdx = headers.indexOf("low");

    if (highIdx === -1 || lowIdx === -1) {
      alert("Pastikan file CSV memiliki kolom 'High' dan 'Low'.");
      return;
    }

    let maxHigh = -Infinity;
    let minLow = Infinity;

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",");
      const hVal = parseFloat(cols[highIdx]);
      const lVal = parseFloat(cols[lowIdx]);
      if (!Number.isNaN(hVal) && hVal > maxHigh) maxHigh = hVal;
      if (!Number.isNaN(lVal) && lVal < minLow) minLow = lVal;
    }

    if (maxHigh > -Infinity && minLow < Infinity) {
      document.getElementById("swingHigh").value = maxHigh.toFixed(2);
      document.getElementById("swingLow").value = minLow.toFixed(2);
      renderRetracementTable(maxHigh, minLow);
    }
  };
  reader.readAsText(file);
});

document.getElementById("btnRun").addEventListener("click", () => {
  const high = parseFloat(document.getElementById("swingHigh").value);
  const low = parseFloat(document.getElementById("swingLow").value);
  const mode = document.getElementById("algoMode").value;
  const n = parseInt(document.getElementById("inputSize").value, 10);

  if (Number.isNaN(high) || Number.isNaN(low) || high <= low) {
    alert("Nilai Swing High harus lebih besar dari Swing Low.");
    return;
  }
  if (Number.isNaN(n) || n < 1) {
    alert("Masukkan nilai n minimal 1.");
    return;
  }
  if ((mode === "recursive" || mode === "both") && n > 36) {
    alert("Untuk mode rekursif naif O(2^n), gunakan n <= 36 agar browser tidak freeze.");
    return;
  }

  renderRetracementTable(high, low);
  document.getElementById("timeTableBody").innerHTML = "";

  let iterMs = null;
  let recMs = null;
  let fibVal = 0;

  if (mode === "iterative" || mode === "both") {
    const iterRes = measureExecution(fibIterative, n);
    iterMs = iterRes.durationMs;
    fibVal = iterRes.result;
  }

  if (mode === "recursive" || mode === "both") {
    const recRes = measureExecution(fibRecursive, n);
    recMs = recRes.durationMs;
    fibVal = recRes.result;
  }

  appendTimeRow(n, fibVal, iterMs, recMs);
  renderChart([`n=${n}`], [iterMs ?? 0], [recMs ?? 0]);
});

document.getElementById("btnBenchmark").addEventListener("click", () => {
  const sizes = document
    .getElementById("benchmarkSizes")
    .value.split(",")
    .map((s) => parseInt(s.trim(), 10))
    .filter((num) => !Number.isNaN(num) && num >= 1 && num <= 36);

  if (sizes.length === 0) {
    alert("Masukkan daftar ukuran input valid (1 s.d. 36), contoh: 1, 5, 10, 15, 20, 25, 30");
    return;
  }

  document.getElementById("timeTableBody").innerHTML = "";
  const labels = [];
  const iterSeries = [];
  const recSeries = [];

  for (const n of sizes) {
    const iterRes = measureExecution(fibIterative, n);
    const recRes = measureExecution(fibRecursive, n);

    appendTimeRow(n, iterRes.result, iterRes.durationMs, recRes.durationMs);
    labels.push(`n=${n}`);
    iterSeries.push(Number(iterRes.durationMs.toFixed(4)));
    recSeries.push(Number(recRes.durationMs.toFixed(4)));
  }

  renderChart(labels, iterSeries, recSeries);
});

// Inisialisasi awal saat halaman dibuka
renderRetracementTable(165.0, 149.2);