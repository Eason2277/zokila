import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";

import { demoDraft, demoRequest } from "./demo-trip";
import { ItineraryView } from "./ItineraryView";
import type { ItineraryDraft } from "./itinerary";
import type { TripRequest, TravelPace } from "./trip-request";

type Platform = "darwin" | "win32" | "linux" | "web";
type WindowAction = "close" | "minimize" | "toggle-fullscreen" | "toggle-maximize";
type IconName = "plus" | "spark" | "compass" | "list" | "sources" | "close" | "arrowUp";

function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
	const shapes: Record<IconName, ReactNode> = {
		plus: <path d="M8 3v10M3 8h10" />,
		spark: <path d="M8 1.7 9.5 6.5 14.3 8 9.5 9.5 8 14.3 6.5 9.5 1.7 8l4.8-1.5z" />,
		compass: <><circle cx="8" cy="8" r="5.7" /><path d="m10.4 5.6-1.2 3.6-3.6 1.2 1.2-3.6z" /></>,
		list: <path d="M5 4h8M5 8h8M5 12h8M2.5 4h.1M2.5 8h.1M2.5 12h.1" />,
		sources: <><circle cx="8" cy="8" r="5.6" /><path d="M8 5v3.4l2.4 1.4" /></>,
		close: <path d="m4 4 8 8M12 4l-8 8" />,
		arrowUp: <path d="M8 13V3M4.5 6.5 8 3l3.5 3.5" />,
	};
	return <svg className="ui-icon" width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[name]}</svg>;
}

function getPlatform(): Platform {
	// Electron 提供真实平台；浏览器预览允许通过查询参数检查不同的窗口控件。
	const appPlatform = window.zokilaWindow?.platform;
	if (appPlatform === "darwin" || appPlatform === "win32" || appPlatform === "linux") return appPlatform;
	const previewPlatform = new URLSearchParams(window.location.search).get("platform");
	if (previewPlatform === "darwin" || previewPlatform === "win32" || previewPlatform === "linux") return previewPlatform;
	const browserPlatform = navigator.platform.toLowerCase();
	if (browserPlatform.includes("mac")) return "darwin";
	if (browserPlatform.includes("win")) return "win32";
	return "web";
}

function WindowControls({ platform, onAction, location }: {
	platform: Platform;
	onAction: (action: WindowAction) => void;
	location: "sidebar" | "topbar";
}) {
	if (platform === "darwin" || platform === "web") {
		if (location === "topbar") return null;
		return <div className="window-controls mac-window-controls" aria-label="macOS 窗口控制">
			<button className="window-dot close" type="button" onClick={() => onAction("close")} aria-label="关闭窗口" />
			<button className="window-dot minimize" type="button" onClick={() => onAction("minimize")} aria-label="最小化窗口" />
			<button className="window-dot maximize" type="button" onClick={() => onAction("toggle-fullscreen")} aria-label="进入或退出全屏" />
		</div>;
	}
	if (location === "sidebar") return null;
	return <div className="window-controls windows-window-controls" aria-label="Windows 窗口控制">
		<button className="window-action" type="button" onClick={() => onAction("minimize")} aria-label="最小化窗口"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8" /></svg></button>
		<button className="window-action" type="button" onClick={() => onAction("toggle-maximize")} aria-label="最大化或还原窗口"><svg className="maximize-glyph" viewBox="0 0 12 12" aria-hidden="true"><rect x="2.25" y="2.25" width="7.5" height="7.5" rx=".6" /></svg><svg className="restore-glyph" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2.5h5.5v5.5M8 4H2.5v5.5H8z" /></svg></button>
		<button className="window-action close-action" type="button" onClick={() => onAction("close")} aria-label="关闭窗口"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="m3 3 6 6M9 3 3 9" /></svg></button>
	</div>;
}

const paceLabels: Record<TravelPace, string> = { relaxed: "轻松", balanced: "适中", packed: "紧凑" };

function formatBudget(request: TripRequest): string {
	if (!request.budgets?.length) return "预算未填写";
	return request.budgets.map((budget) => `${budget.amount} ${budget.currency}／${budget.scope === "group" ? "同行人合计" : "每人"}`).join("、");
}

function TripRequestDialog({ initial, onClose, onSave }: {
	initial?: TripRequest;
	onClose: () => void;
	onSave: (request: TripRequest) => void;
}) {
	const [error, setError] = useState("");

	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		const destination = String(data.get("destination") ?? "").trim();
		const startDate = String(data.get("startDate") ?? "");
		const endDate = String(data.get("endDate") ?? "");
		if (!destination) {
			setError("请填写目的地。");
			return;
		}
		if (endDate < startDate) {
			setError("结束日期不能早于出发日期。");
			return;
		}
		const budgetInput = String(data.get("budget") ?? "").trim();
		const budget = budgetInput ? Number(budgetInput) : undefined;
		if (budget !== undefined && (!Number.isFinite(budget) || budget <= 0)) {
			setError("预算需要大于零；暂时不确定可以留空。");
			return;
		}
		const splitItems = (value: FormDataEntryValue | null) => String(value ?? "").split(/[，,、\n]/).map((item) => item.trim()).filter(Boolean);
		// 这里只建立用户输入；Pi 尚未连接，保存条件不会生成行程或发送个人信息。
		onSave({
			destination,
			startDate,
			endDate,
			partySize: Number(data.get("partySize")),
			pace: String(data.get("pace")) as TravelPace,
			interests: splitItems(data.get("interests")),
			constraints: splitItems(data.get("constraints")),
			...(budget === undefined ? {} : { budgets: [{ amount: budget, currency: "CNY", scope: String(data.get("budgetScope")) as "group" | "per-person" }] }),
		});
	}

	return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
		<section className="modal trip-modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
			<div className="modal-heading"><div><span className="section-eyebrow">TRIP REQUEST</span><h2 id="modalTitle">{initial ? "调整行程条件" : "新建行程"}</h2><p>填写已知条件；不确定的预算和偏好可以留空。</p></div><button className="modal-close" type="button" onClick={onClose} aria-label="关闭"><Icon name="close" /></button></div>
			<form className="trip-form" onSubmit={submit}>
				<label>目的地<input name="destination" placeholder="例如：杭州" defaultValue={initial?.destination} required autoFocus /></label>
				<div className="form-grid"><label>出发日期<input name="startDate" type="date" defaultValue={initial?.startDate} required /></label><label>结束日期<input name="endDate" type="date" defaultValue={initial?.endDate} required /></label></div>
				<div className="form-grid"><label>出行人数<input name="partySize" type="number" min="1" step="1" defaultValue={initial?.partySize ?? 1} required /></label><label>行程节奏<select name="pace" defaultValue={initial?.pace ?? "balanced"}><option value="relaxed">轻松</option><option value="balanced">适中</option><option value="packed">紧凑</option></select></label></div>
				<div className="form-grid"><label>预算（人民币，可留空）<input name="budget" type="number" min="1" step="1" defaultValue={initial?.budgets?.[0]?.amount} placeholder="例如：3000" /></label><label>预算范围<select name="budgetScope" defaultValue={initial?.budgets?.[0]?.scope ?? "group"}><option value="group">同行人合计</option><option value="per-person">每人</option></select></label></div>
				<label>兴趣（用逗号分隔，可留空）<input name="interests" defaultValue={initial?.interests.join("，")} placeholder="例如：美食，博物馆" /></label>
				<label>需要照顾的约束（可留空）<textarea name="constraints" rows={2} defaultValue={initial?.constraints.join("，")} placeholder="例如：带老人，少走路" /></label>
				{error && <p className="form-error" role="alert">{error}</p>}
				<div className="form-note"><span>i</span> 条件只保存在当前页面内；关闭或刷新后不会留存。Pi Agent 与真实资料查询尚未接入。</div>
				{initial && <p className="form-caution">保存调整后，当前演示行程会隐藏；已确认条目不会自动迁移到新条件。</p>}
				<div className="modal-actions"><button className="button button-soft" type="button" onClick={onClose}>取消</button><button className="button button-primary" type="submit">保存行程条件</button></div>
			</form>
		</section>
	</div>;
}

export function App() {
	const platform = getPlatform();
	const [request, setRequest] = useState<TripRequest>(demoRequest);
	const [draft, setDraft] = useState<ItineraryDraft | null>(demoDraft);
	const [dialogMode, setDialogMode] = useState<"new" | "edit" | null>(null);
	const [toast, setToast] = useState("");
	const [isWindowLarge, setIsWindowLarge] = useState(false);
	const toastTimer = useRef<number | undefined>(undefined);

	useEffect(() => {
		document.body.classList.add(`platform-${platform}`);
		return () => document.body.classList.remove(`platform-${platform}`);
	}, [platform]);
	useEffect(() => {
		const api = window.zokilaWindow;
		if (!api) return;
		void api.isMaximized().then(setIsWindowLarge).catch(() => undefined);
		return api.onMaximizedChange(setIsWindowLarge);
	}, []);
	useEffect(() => {
		document.body.classList.toggle("is-maximized", isWindowLarge);
	}, [isWindowLarge]);
	useEffect(() => () => window.clearTimeout(toastTimer.current), []);
	useEffect(() => {
		if (!dialogMode) return;
		const onEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setDialogMode(null); };
		window.addEventListener("keydown", onEscape);
		return () => window.removeEventListener("keydown", onEscape);
	}, [dialogMode]);

	function showToast(message: string) {
		setToast(message);
		window.clearTimeout(toastTimer.current);
		toastTimer.current = window.setTimeout(() => setToast(""), 3200);
	}

	async function handleWindowAction(action: WindowAction) {
		const api = window.zokilaWindow;
		if (!api) {
			showToast("窗口按钮会在 Electron 桌面应用中控制窗口。");
			return;
		}
		try {
			if (action === "minimize") await api.minimize();
			if (action === "close") await api.close();
			if (action === "toggle-maximize") setIsWindowLarge(await api.toggleMaximize());
			if (action === "toggle-fullscreen") setIsWindowLarge(await api.toggleFullScreen());
		} catch {
			showToast("窗口控制暂时不可用。");
		}
	}

	function saveRequest(next: TripRequest) {
		setRequest(next);
		setDraft(null);
		setDialogMode(null);
		showToast("行程条件已记录在当前页面；Agent 生成尚未接入。");
	}

	function showDemo() {
		setRequest(demoRequest);
		setDraft(demoDraft);
	}

	const sourceItems = draft?.days.flatMap((day) => day.stops.flatMap((stop) => stop.sources.map((source) => ({ stop: stop.title, source })))) ?? [];

	return <div className="app-shell">
		<aside className="sidebar">
			<WindowControls platform={platform} onAction={(action) => void handleWindowAction(action)} location="sidebar" />
			<div className="brand-lockup"><div className="brand-mark" aria-hidden="true">Z</div><div><div className="brand-name">Zokila</div><div className="brand-caption">走起啦 · 旅行助手原型</div></div></div>
			<nav className="main-nav" aria-label="主导航">
				<button className="nav-item active" type="button" onClick={() => document.getElementById("itinerary")?.scrollIntoView({ behavior: "smooth" })}><span className="nav-icon"><Icon name="compass" /></span>行程概览</button>
				<button className="nav-item" type="button" onClick={() => document.getElementById("review")?.scrollIntoView({ behavior: "smooth" })}><span className="nav-icon"><Icon name="list" /></span>待确认事项</button>
				<button className="nav-item" type="button" onClick={() => document.getElementById("sources")?.scrollIntoView({ behavior: "smooth" })}><span className="nav-icon"><Icon name="sources" /></span>资料来源</button>
				<button className="nav-item" type="button" onClick={() => setDialogMode("new")}><span className="nav-icon"><Icon name="plus" /></span>新建行程</button>
			</nav>
			<div className="sidebar-section"><div className="sidebar-heading">当前行程</div><div className="recent-list">
				{!draft && <div className="recent-item selected"><span className="mini-cover cover-germany">行</span><span className="recent-copy"><strong>{request.destination}</strong><small>本次页面 · 尚未生成</small></span></div>}
				<button className={`recent-item ${draft ? "selected" : ""}`} type="button" onClick={showDemo}><span className="mini-cover cover-asia">杭</span><span className="recent-copy"><strong>杭州两日演示行程</strong><small>占位资料 · 可重新查看</small></span></button>
			</div></div>
			<div className="sidebar-bottom"><div className="workspace-switcher"><div className="workspace-avatar">走</div><div className="workspace-copy"><strong>个人行程</strong><span>仅当前页面 · 未同步</span></div></div></div>
		</aside>
		<main className="main-area">
			<header className="topbar"><span className="topbar-title">走起啦 / 行程规划</span><div className="topbar-actions"><span className="topbar-mode">本地演示</span><button className="button button-soft topbar-create" type="button" onClick={() => setDialogMode("new")}><Icon name="plus" size={14} />新建行程</button><WindowControls platform={platform} onAction={(action) => void handleWindowAction(action)} location="topbar" /></div></header>
			<div className="page-scroll">
				<div className="breadcrumb-line"><span>我的行程</span><span className="crumb-slash">/</span><strong>{request.destination}</strong><span className="demo-status"><i />{draft ? "演示草稿" : "未生成行程"}</span></div>
				<section className="hero-section" aria-labelledby="pageTitle"><div className="hero-art" aria-label={`${request.destination}行程主题封面`}><div className="art-grid" /><div className="travel-route" /><span className="travel-cover-label">ZOKILA / TRAVEL NOTES</span><strong className="travel-cover-destination">{request.destination}</strong><span className="travel-cover-footer">PLAN · EXPLORE · CONFIRM</span></div><div className="hero-copy"><div className="hero-kicker"><span className="kicker-line" /> PERSONAL TRAVEL <span className="kicker-dot">•</span> 行程草稿</div><h1 id="pageTitle">{request.destination}旅行计划</h1><p className="page-subtitle">把出发条件、每日安排和待核查信息放在一处，逐项确认后再出发。</p><div className="hero-actions"><button className="button button-primary" type="button" onClick={() => setDialogMode("edit")}>调整行程条件</button><button className="button button-soft" type="button" onClick={() => document.getElementById("itinerary")?.scrollIntoView({ behavior: "smooth" })}>查看每日安排</button></div><div className="hero-meta"><span>{request.startDate} 至 {request.endDate}</span><span>·</span><span>{request.partySize} 人</span><span>·</span><span>{paceLabels[request.pace]}节奏</span></div></div></section>
				<div className="demo-notice" role="note"><span className="notice-icon">i</span><span><strong>{draft ? "演示行程" : "本地条件"}</strong>　{draft ? "以下地点、时间、预算估算和来源均为占位示例，不能作为真实出行依据。" : "当前只记录输入条件；行程生成、保存和外部资料查询尚未接入。"}</span></div>
				<section className="trip-conditions" aria-label="已填写的行程条件"><div><span>预算</span><strong>{formatBudget(request)}</strong></div><div><span>兴趣</span><strong>{request.interests.length ? request.interests.join("、") : "尚未填写"}</strong></div><div><span>出行约束</span><strong>{request.constraints.length ? request.constraints.join("、") : "尚未填写"}</strong></div></section>
				<section id="itinerary" className="travel-section"><div className="section-heading"><div><span className="section-eyebrow">ITINERARY</span><h2>每日安排</h2><p>{draft ? "按日期查看演示行程，逐项留意来源、查询日期与待核查状态。" : "填写的条件已显示在上方，尚未生成每日安排。"}</p></div></div>{draft ? <ItineraryView draft={draft} /> : <div className="empty-trip"><Icon name="compass" size={26} /><h3>行程尚未生成</h3><p>Pi Agent 尚未连接。你填写的条件只在本次页面中显示，刷新后会恢复演示行程。</p></div>}</section>
				<section id="review" className="travel-section review-section"><div className="section-heading"><div><span className="section-eyebrow">REVIEW</span><h2>待确认事项</h2><p>把假设、问题、风险和预算提示分开查看。</p></div></div>{draft ? <div className="review-grid"><ReviewCard title="行程假设" items={draft.assumptions} empty="暂无假设" /><ReviewCard title="待回答问题" items={draft.openQuestions} empty="暂无待回答问题" /><ReviewCard title="风险提示" items={draft.warnings} empty="暂无风险提示" /><ReviewCard title="预算提示" items={draft.budgetNotes} empty="暂无预算提示" /></div> : <p className="review-empty">生成行程后，这里会显示需要确认的内容。</p>}</section>
				<section id="sources" className="travel-section sources-section"><div className="section-heading"><div><span className="section-eyebrow">SOURCES</span><h2>资料来源</h2><p>演示来源为占位内容，不提供可点击的外部链接。</p></div></div>{sourceItems.length ? <ul className="source-list">{sourceItems.map(({ stop, source }, index) => <li key={`${stop}-${source.label}-${index}`}><strong>{source.label}</strong><span>用于：{stop}</span><time dateTime={source.retrievedAt}>查询日期：{source.retrievedAt.slice(0, 10)}</time><small>演示占位</small></li>)}</ul> : <p className="review-empty">当前行程没有来源记录。</p>}</section>
			</div>
			<div className="assistant-dock"><div className="dock-agent"><span className="agent-mark"><Icon name="spark" size={15} /></span><div><strong>旅行助手</strong><small><i />尚未接入</small></div></div><div className="assistant-placeholder"><span>行程对话与局部调整将在接入 Pi Agent 后开放。</span><button className="button button-soft" type="button" onClick={() => setDialogMode("edit")}>先调整条件 <Icon name="arrowUp" size={14} /></button></div></div>
		</main>
		{toast && <div className="toast visible" role="status" aria-live="polite">{toast}</div>}
		{dialogMode && <TripRequestDialog initial={dialogMode === "edit" ? request : undefined} onClose={() => setDialogMode(null)} onSave={saveRequest} />}
	</div>;
}

function ReviewCard({ title, items, empty }: { title: string; items: string[]; empty: string }) {
	return <section className="review-card"><h3>{title}</h3>{items.length ? <ul>{items.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul> : <p>{empty}</p>}</section>;
}
