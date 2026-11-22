import type { EvidenceStatus, ItineraryDraft, StopKind } from "./itinerary";

// 数据里的类别和依据状态分别映射为用户能辨认的标签；状态以 stop.status 为准。
const kindLabels: Record<StopKind, string> = {
	sight: "景点",
	meal: "用餐",
	transport: "交通",
	activity: "活动",
	rest: "休息",
};
const statusLabels: Record<EvidenceStatus, string> = {
	sourced: "有来源",
	unverified: "待核查",
	inferred: "建议",
};

export function ItineraryView({ draft }: { draft: ItineraryDraft }) {
	return <div className="itinerary-days">
		{draft.days.map((day, dayIndex) => <section className="day-card" key={day.date} aria-labelledby={`day-${day.date}`}>
			<header className="day-heading"><div><span>DAY {String(dayIndex + 1).padStart(2, "0")}</span><h3 id={`day-${day.date}`}>{day.date}</h3></div><small>{day.stops.length} 项安排</small></header>
			<ol className="stop-list">
				{day.stops.map((stop) => <li className="stop-row" key={stop.id}>
					<time className="stop-time">{stop.startTime ?? "待定"}</time>
					<div className="stop-main"><h4>{stop.title}</h4>
						{stop.location && <p className="stop-location">{stop.location}</p>}
						{stop.durationMinutes && <p className="stop-note">预计停留 {stop.durationMinutes} 分钟</p>}
						{stop.notes && <p className="stop-note">备注：{stop.notes}</p>}
						<div className="stop-sources">{stop.sources.length === 0 ? "无来源" : stop.sources.map((source) => `${source.label}（${source.retrievedAt.slice(0, 10)} 查询）`).join("、")}</div>
					</div>
					<div className="stop-tags"><span className="kind-tag">{kindLabels[stop.kind]}</span><span className={`evidence-tag evidence-${stop.status}`}>{statusLabels[stop.status]}</span>{stop.userConfirmed && <span className="confirmed-tag">已确认</span>}</div>
				</li>)}
			</ol>
		</section>)}
	</div>;
}
