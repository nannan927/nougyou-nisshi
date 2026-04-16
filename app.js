const STORAGE_KEY = "personal-agri-journal-entries";

const entryForm = document.getElementById("entryForm");
const resetButton = document.getElementById("resetButton");
const searchInput = document.getElementById("searchInput");
const moodFilter = document.getElementById("moodFilter");
const photoInput = document.getElementById("photoInput");
const photoPreview = document.getElementById("photoPreview");
const photoPreviewWrap = document.getElementById("photoPreviewWrap");
const clearPhotoButton = document.getElementById("clearPhotoButton");
const entryList = document.getElementById("entryList");
const entryTemplate = document.getElementById("entryTemplate");
const exportJsonButton = document.getElementById("exportJsonButton");
const exportTxtButton = document.getElementById("exportTxtButton");
const mobileSaveButton = document.getElementById("mobileSaveButton");
const mobileExportButton = document.getElementById("mobileExportButton");

const totalCount = document.getElementById("totalCount");
const monthlyCount = document.getElementById("monthlyCount");
const followUpCount = document.getElementById("followUpCount");
const visibleCount = document.getElementById("visibleCount");
const placeCount = document.getElementById("placeCount");
const photoVisibleCount = document.getElementById("photoVisibleCount");

const today = new Date().toISOString().slice(0, 10);
let pendingPhotoData = "";
let entries = loadEntries();

entryForm.elements.date.value = today;
renderEntries();

function seedEntries() {
  return [
    {
      id: crypto.randomUUID(),
      date: today,
      place: "北側ハウス",
      headline: "潅水の量を増やすべきか迷った日",
      observation: "朝の時点で土の表面は乾いていたが、株元には少し湿り気が残っていた。葉先は軽く反り、午後は気温が上がりそうだった。",
      uncertainty: "今すぐ多めに潅水すると過湿になるかもしれないし、控えすぎると夕方にしおれる気もした。",
      decisionReason: "昨日より風が強く、乾きが早いと見た。株の勢いはまだ落ちていなかったので、一度に増やすのではなく回数を分けて様子を見る判断にした。",
      followUp: "明日の朝、葉の張りと土の深さの湿りを見て、今日の判断が合っていたか確かめる。",
      mood: "少し迷っている",
      topic: "トマト、潅水",
      weather: "晴れ",
      hours: "2",
      task: "潅水、見回り",
      materials: "",
      photo: "",
    },
    {
      id: crypto.randomUUID(),
      date: today,
      place: "露地A",
      headline: "葉色の変化に少し手応えを感じた",
      observation: "先週より葉の色が均一になり、新芽の伸びも揃ってきた。畝ごとの差も前より小さい。",
      uncertainty: "追肥の効き始めなのか、単に気温が安定した影響なのかはまだ断定できない。",
      decisionReason: "今日は追加の手を入れず、変化をもう数日見てから判断した方が良いと考えた。焦って次の資材を入れるより、今の状態を見極めたい。",
      followUp: "三日後に葉色と茎の太さをもう一度見て、追肥の影響かどうかを整理する。",
      mood: "手応えがある",
      topic: "じゃがいも、葉色",
      weather: "くもり",
      hours: "1.5",
      task: "観察、畝の確認",
      materials: "",
      photo: "",
    },
  ];
}

function normalizeEntries(items) {
  return items.map((entry) => ({
    id: entry.id || crypto.randomUUID(),
    date: entry.date || today,
    place: entry.place || entry.field || "",
    headline: entry.headline || entry.task || "",
    observation: entry.observation || entry.notes || "",
    uncertainty: entry.uncertainty || "",
    decisionReason: entry.decisionReason || "",
    followUp: entry.followUp || "",
    mood: entry.mood || "",
    topic: entry.topic || entry.crop || "",
    weather: entry.weather || "",
    hours: String(entry.hours || ""),
    task: entry.task || "",
    materials: entry.materials || "",
    photo: entry.photo || "",
  }));
}

function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = seedEntries();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }

    return normalizeEntries(JSON.parse(raw));
  } catch {
    const seeded = seedEntries();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }
}

function saveEntries() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function formatDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(year, month - 1, day));
}

function getFilteredEntries() {
  const keyword = searchInput.value.trim().toLowerCase();
  const mood = moodFilter.value;

  return [...entries]
    .filter((entry) => {
      const text = [
        entry.place,
        entry.headline,
        entry.observation,
        entry.uncertainty,
        entry.decisionReason,
        entry.followUp,
        entry.topic,
      ]
        .join(" ")
        .toLowerCase();

      const matchesKeyword = !keyword || text.includes(keyword);
      const matchesMood = !mood || entry.mood === mood;
      return matchesKeyword && matchesMood;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

function updateSummary(filteredEntries) {
  totalCount.textContent = entries.length;
  visibleCount.textContent = filteredEntries.length;
  monthlyCount.textContent = entries.filter((entry) => entry.date.startsWith(today.slice(0, 7))).length;
  followUpCount.textContent = entries.filter((entry) => entry.followUp.trim()).length;
  placeCount.textContent = new Set(filteredEntries.map((entry) => entry.place)).size;
  photoVisibleCount.textContent = filteredEntries.filter((entry) => entry.photo).length;
}

function makeChips(entry) {
  const chips = [`場所: ${entry.place}`];
  if (entry.mood) {
    chips.push(`気分: ${entry.mood}`);
  }
  if (entry.topic) {
    chips.push(`テーマ: ${entry.topic}`);
  }
  return chips;
}

function renderEntries() {
  const filteredEntries = getFilteredEntries();
  updateSummary(filteredEntries);
  entryList.innerHTML = "";

  if (filteredEntries.length === 0) {
    entryList.innerHTML =
      '<div class="empty-state">まだ条件に合う記録がありません。言葉を変えて探すか、新しい日誌を書いてください。</div>';
    return;
  }

  filteredEntries.forEach((entry) => {
    const fragment = entryTemplate.content.cloneNode(true);
    fragment.querySelector(".entry-date").textContent = formatDate(entry.date);
    fragment.querySelector(".entry-headline").textContent = entry.headline;

    const chipWrap = fragment.querySelector(".entry-chips");
    makeChips(entry).forEach((value) => {
      const chip = document.createElement("span");
      chip.textContent = value;
      chipWrap.appendChild(chip);
    });

    if (entry.photo) {
      const image = fragment.querySelector(".entry-photo");
      image.src = entry.photo;
      image.classList.remove("is-hidden");
    }

    fragment.querySelector(".entry-observation").textContent = entry.observation || "記録なし";

    const uncertaintyWrap = fragment.querySelector(".entry-uncertainty-wrap");
    if (entry.uncertainty.trim()) {
      fragment.querySelector(".entry-uncertainty").textContent = entry.uncertainty;
    } else {
      uncertaintyWrap.classList.add("is-hidden");
    }

    fragment.querySelector(".entry-decision").textContent = entry.decisionReason || "記録なし";

    const followUpWrap = fragment.querySelector(".entry-follow-up-wrap");
    if (entry.followUp.trim()) {
      fragment.querySelector(".entry-follow-up").textContent = entry.followUp;
    } else {
      followUpWrap.classList.add("is-hidden");
    }

    const meta = [];
    if (entry.weather) {
      meta.push(`天気: ${entry.weather}`);
    }
    if (entry.hours) {
      meta.push(`作業時間: ${entry.hours}時間`);
    }
    if (entry.task) {
      meta.push(`作業: ${entry.task}`);
    }
    if (entry.materials) {
      meta.push(`資材: ${entry.materials}`);
    }

    fragment.querySelector(".entry-meta-note").textContent =
      meta.length > 0 ? meta.join(" / ") : "管理項目は記録していません。";

    fragment.querySelector(".delete-button").dataset.id = entry.id;
    entryList.appendChild(fragment);
  });
}

function clearPendingPhoto() {
  pendingPhotoData = "";
  photoInput.value = "";
  photoPreview.removeAttribute("src");
  photoPreviewWrap.classList.add("is-hidden");
}

function resetForm() {
  entryForm.reset();
  entryForm.elements.date.value = today;
  clearPendingPhoto();
}

function showPhotoPreview(dataUrl) {
  pendingPhotoData = dataUrl;
  photoPreview.src = dataUrl;
  photoPreviewWrap.classList.remove("is-hidden");
}

function resizeImage(file, maxSize = 1600, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const ratio = Math.min(maxSize / image.width, maxSize / image.height, 1);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * ratio);
        canvas.height = Math.round(image.height * ratio);
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("画像を処理できませんでした。"));
          return;
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      image.onerror = () => reject(new Error("画像の読み込みに失敗しました。"));
      image.src = reader.result;
    };

    reader.onerror = () => reject(new Error("画像ファイルを読み込めませんでした。"));
    reader.readAsDataURL(file);
  });
}

function downloadFile(name, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

function exportJson() {
  const payload = {
    exportedAt: new Date().toISOString(),
    entries,
  };

  downloadFile(
    `personal-agri-journal-${today}.json`,
    JSON.stringify(payload, null, 2),
    "application/json;charset=utf-8"
  );
}

function exportText() {
  const content = getFilteredEntries()
    .map((entry) => {
      const lines = [
        `${formatDate(entry.date)} ${entry.headline}`,
        `場所: ${entry.place}`,
      ];

      if (entry.mood) {
        lines.push(`気分: ${entry.mood}`);
      }
      if (entry.topic) {
        lines.push(`テーマ: ${entry.topic}`);
      }

      lines.push("");
      lines.push("今日見たこと");
      lines.push(entry.observation || "");

      if (entry.uncertainty.trim()) {
        lines.push("");
        lines.push("迷ったこと");
        lines.push(entry.uncertainty);
      }

      lines.push("");
      lines.push("なぜその判断をしたか");
      lines.push(entry.decisionReason || "");

      if (entry.followUp.trim()) {
        lines.push("");
        lines.push("次に確かめたいこと");
        lines.push(entry.followUp);
      }

      return lines.join("\n");
    })
    .join("\n\n----------------------------------------\n\n");

  downloadFile(`personal-agri-journal-${today}.txt`, content, "text/plain;charset=utf-8");
}

entryForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(entryForm);
  const photoFile = photoInput.files[0];
  let photo = pendingPhotoData;

  if (photoFile && !pendingPhotoData) {
    photo = await resizeImage(photoFile);
  }

  entries.push({
    id: crypto.randomUUID(),
    date: String(formData.get("date")),
    place: String(formData.get("place")).trim(),
    headline: String(formData.get("headline")).trim(),
    observation: String(formData.get("observation")).trim(),
    uncertainty: String(formData.get("uncertainty")).trim(),
    decisionReason: String(formData.get("decisionReason")).trim(),
    followUp: String(formData.get("followUp")).trim(),
    mood: String(formData.get("mood")).trim(),
    topic: String(formData.get("topic")).trim(),
    weather: String(formData.get("weather")).trim(),
    hours: String(formData.get("hours")).trim(),
    task: String(formData.get("task")).trim(),
    materials: String(formData.get("materials")).trim(),
    photo,
  });

  saveEntries();
  resetForm();
  renderEntries();
});

photoInput.addEventListener("change", async () => {
  const file = photoInput.files[0];
  if (!file) {
    clearPendingPhoto();
    return;
  }

  try {
    showPhotoPreview(await resizeImage(file));
  } catch (error) {
    alert(error.message);
    clearPendingPhoto();
  }
});

clearPhotoButton.addEventListener("click", clearPendingPhoto);
resetButton.addEventListener("click", resetForm);
searchInput.addEventListener("input", renderEntries);
moodFilter.addEventListener("change", renderEntries);
exportJsonButton.addEventListener("click", exportJson);
exportTxtButton.addEventListener("click", exportText);
mobileSaveButton.addEventListener("click", () => entryForm.requestSubmit());
mobileExportButton.addEventListener("click", exportJson);

entryList.addEventListener("click", (event) => {
  const button = event.target.closest(".delete-button");
  if (!button) {
    return;
  }

  entries = entries.filter((entry) => entry.id !== button.dataset.id);
  saveEntries();
  renderEntries();
});
