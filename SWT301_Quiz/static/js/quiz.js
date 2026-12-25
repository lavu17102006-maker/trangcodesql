"use strict";
const get = id => document.getElementById(id);
const view = document.body.dataset.view;
let state, index = 0, answers = {}, queued = Promise.resolve(), submitting = false;
const historyKey = "swt301:history";

function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
}
function store(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Server still saves progress. */ }
}
function showError(error) {
    get("error").textContent = error.message;
    get("error").hidden = false;
}
async function api(path, body) {
    const response = await fetch("/api/" + path, body === undefined ? {cache:"no-store"} : {
        method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) throw Error(payload?.error ?? "Không thể lưu hoặc tải bài. Hãy thử lại.");
    return payload;
}
function clock(seconds) {
    const fields = [Math.floor(seconds / 60) % 60, seconds % 60];
    if (seconds >= 3600) fields.unshift(Math.floor(seconds / 3600));
    return fields.map(n => String(n).padStart(2, "0")).join(":");
}
function history() {
    const rows = read(historyKey, []);
    if (view === "index") {
        get("history").replaceChildren(...rows.map(row => {
            const p = document.createElement("p");
            p.textContent = new Date(row.date).toLocaleString("vi-VN") + " · " + row.score.toFixed(2) +
                "/10 · " + row.correct + "/" + row.total + " câu đúng · " + clock(row.duration);
            return p;
        }));
        if (!rows.length) get("history").textContent = "Chưa có bài đã nộp.";
    } else if (!rows.some(row => row.id === state.id)) {
        store(historyKey, [{id:state.id, date:state.finished * 1000, total:state.questions.length,
            ...state.summary}, ...rows]);
    }
}
const draftKey = () => "swt301:draft:" + state.id;
const snapshot = () => ({id:state.id, index, answers:structuredClone(answers)});
function save(submit = false) {
    const data = snapshot();
    if (!submit) store(draftKey(), data);
    const next = queued.catch(() => {}).then(() => api("attempt", {...data, submit}));
    queued = next;
    if (!submit) {
        next.then(() => {
            if (JSON.stringify(read(draftKey(), null)) === JSON.stringify(data)) {
                try { localStorage.removeItem(draftKey()); } catch { /* Leave draft available. */ }
            }
        }).catch(showError);
    }
    return next;
}
function move(position) {
    if (submitting) return;
    index = position;
    render();
    if (view === "quiz") save();
}
function grid(filter = "") {
    const cells = state.questions.flatMap((q, i) => {
        if (filter && filter !== q.result) return [];
        const button = document.createElement("button");
        button.textContent = i + 1;
        button.className = (q.result ?? (answers[q.id]?.length ? "answered" : "")) + (i === index ? " active" : "");
        button.setAttribute("aria-label", "Câu " + (i + 1) + (q.result ? " " + q.result : ""));
        if (i === index) button.setAttribute("aria-current", "true");
        button.onclick = () => move(i);
        return [button];
    });
    get("grid").replaceChildren(...cells);
}
function render() {
    const total = state.questions.length;
    const question = state.questions[index];
    const chosen = answers[question.id] ?? [];
    const reviewing = view === "result";
    get("question").textContent = "Question " + (index + 1) + "/" + total;
    get("kind").textContent = question.type === "single" ? "Single Choice" : "Multiple Choice";
    const src = "/static/" + question.image;
    if (get("slide").getAttribute("src") !== src) get("slide").src = src;
    get("options").replaceChildren(...question.options.map(option => {
        const span = document.createElement("span");
        span.textContent = option;
        if (reviewing) {
            span.className = question.correct_answers.includes(option) ? "correct" :
                chosen.includes(option) ? "incorrect" : "";
            return span;
        }
        const label = document.createElement("label");
        const input = document.createElement("input");
        input.type = question.type === "single" ? "radio" : "checkbox";
        input.name = "answer";
        input.value = option;
        input.checked = chosen.includes(option);
        input.disabled = submitting;
        input.onchange = () => {
            answers[question.id] = [...get("options").querySelectorAll("input:checked")].map(el => el.value);
            updateProgress();
            grid();
            save();
        };
        label.append(input, span);
        return label;
    }));
    if (reviewing) {
        const statuses = {correct:"Correct", incorrect:"Incorrect", unanswered:"Unanswered"};
        get("review").textContent = statuses[question.result] + " · Đã chọn " +
            (chosen.join(", ") || "—") + " · Đáp án đúng " + question.correct_answers.join(", ");
    } else {
        get("prev").disabled = index === 0 || submitting;
        get("next").disabled = index === total - 1 || submitting;
        updateProgress();
    }
    grid(reviewing ? get("filter").value : "");
}
function updateProgress() {
    const count = Object.values(answers).filter(value => value.length).length;
    const total = state.questions.length;
    get("progressText").textContent = count + "/" + total + " đã trả lời";
    get("progress").max = total;
    get("progress").value = count;
    get("counts").textContent = count + " đã làm · " + (total-count) + " chưa làm";
}
function result() {
    const {score, percentage, correct, incorrect, unanswered, duration} = state.summary;
    const total = state.questions.length;
    get("score").textContent = score.toFixed(2) + " / 10";
    get("metrics").textContent = total + " câu · " + correct + " đúng · " + incorrect +
        " sai · " + unanswered + " bỏ trống · " + percentage.toFixed(2) + "% · " + clock(duration);
    const split = (correct + incorrect) / total * 100;
    get("chart").style.background = "conic-gradient(#38a878 0 " + percentage + "%, #e47786 " +
        percentage + "% " + split + "%, #dce5f2 " + split + "%)";
    get("chart").setAttribute("aria-label", correct + " đúng, " + incorrect + " sai, " + unanswered + " bỏ trống");
    get("wrong").disabled = !incorrect;
    get("filter").onchange = () => {
        const filter = get("filter").value;
        const first = state.questions.findIndex(q => !filter || q.result === filter);
        if (first >= 0) move(first);
        else { grid(filter); get("grid").textContent = "Không có câu hỏi phù hợp."; }
    };
    history();
}
async function setup() {
    document.querySelectorAll("[data-start]").forEach(button => button.onclick = async () => {
        button.disabled = true;
        try { await api("start", {mode:button.dataset.start}); location.assign("/quiz"); }
        catch (error) { showError(error); button.disabled = false; }
    });
    if (view === "index") history();
    state = await api("attempt");
    if (view === "index") {
        const resume = get("resume");
        resume.hidden = !state;
        if (state?.finished) { resume.textContent = "Xem kết quả gần nhất"; resume.href = "/result"; }
        return;
    }
    if (!state) return location.replace("/");
    if (view === "quiz" && state.finished !== null) return location.replace("/result");
    if (view === "result" && state.finished === null) return location.replace("/quiz");
    const draft = view === "quiz" ? read(draftKey(), null) : null;
    index = draft?.index ?? state.index;
    answers = draft?.answers ?? state.answers;
    get("enlarge").onclick = () => {
        get("zoomImage").src = get("slide").src;
        get("zoom").showModal();
    };
    if (view === "result") result();
    else {
        if (draft) save();
        get("live").hidden = get("progress").hidden = false;
        function tick() { get("timer").textContent = clock(Math.max(0, Math.floor(Date.now()/1000)-state.started)); }
        tick();
        setInterval(tick, 1000);
        get("prev").onclick = () => move(index-1);
        get("next").onclick = () => move(index+1);
        get("submit").onclick = () => {
            const blank = state.questions.filter(q => !answers[q.id]?.length).length;
            get("confirmText").textContent = blank ? "Còn " + blank + " câu chưa trả lời. Bạn có muốn nộp bài?" :
                "Bạn có muốn nộp bài và xem kết quả?";
            get("confirm").returnValue = "";
            get("confirm").showModal();
        };
        get("confirm").onclose = async () => {
            if (get("confirm").returnValue !== "submit") return;
            submitting = get("submit").disabled = true;
            render();
            try {
                await save(true);
                try { localStorage.removeItem(draftKey()); } catch { /* The submitted state takes precedence. */ }
                location.replace("/result");
            } catch (error) {
                showError(error);
                submitting = get("submit").disabled = false;
                render();
            }
        };
    }
    render();
}
setup().catch(showError);