import React, { useState } from "react";
import { apiClient } from "../api";
import { useApp } from "../context/AppContext";
import { useBookmarks } from "../hooks/useBookmarks";
import { toast } from "../hooks/useToast";
import { Bookmark, BookmarkCheck, ExternalLink, Sparkles, Calendar, RefreshCw } from "lucide-react";
import { calculateMatchScore } from "../utils/matchingEngine";

export default function JobCard({ job, matchResult, onAssist }) {
  const { resumeData, fetchApplications, applications } = useApp();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const [now] = useState(() => Date.now());
  const isApplied = applications.some(app => app.job_id === job.id);
  const bookmarked = isBookmarked(job.id);

  const handleBookmark = () => {
    toggleBookmark(job);
    toast({ title: bookmarked ? "Removed" : "Saved", message: bookmarked ? "Job removed" : "Job saved", type: bookmarked ? "info" : "success", duration: 2000 });
  };

  const handleApply = async () => {
    if (!resumeData?.id || isApplied) return;
    try {
      await apiClient("/applications/apply?resume_id=" + resumeData.id + "&job_id=" + job.id, { method: "POST" });
      fetchApplications();
      toast({ title: "Applied!", message: "Opening application page", type: "success", duration: 3000 });
    } catch (err) { console.error(err); }
  };

  const result = matchResult || calculateMatchScore(resumeData, job);
  const visibleScore = result.match_percentage;
  const scoreColor = visibleScore > 70 ? "var(--success)" : visibleScore > 40 ? "var(--warning)" : "var(--danger)";
  const publicationTime = job.publication_date ? new Date(job.publication_date).getTime() : NaN;
  const checkedTime = job.last_checked_at ? new Date(job.last_checked_at).getTime() : NaN;
  const ageDays = Number.isFinite(publicationTime) ? Math.max(0, Math.floor((now - publicationTime) / 86400000)) : null;
  const relativeAge = (timestamp) => {
    if (!Number.isFinite(timestamp)) return null;
    const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));
    if (seconds < 60) return "just now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    const days = Math.floor(seconds / 86400);
    if (days === 1) return "yesterday";
    if (days < 7) return `${days}d ago`;
    if (days < 30) return `${Math.floor(days / 7)}w ago`;
    return `${Math.floor(days / 30)}mo ago`;
  };
  const timeAgo = ageDays === 0 ? "Today" : relativeAge(publicationTime);
  const checkedAgo = relativeAge(checkedTime);

  const loc = job.location || "";
  const excerpt = job.excerpt || (job.description ? job.description.substring(0, 150) + "..." : "");

  return (
    <div className="glass-panel" style={{ padding: "1.25rem", gap: "0.875rem" }}>
      <button onClick={handleBookmark} className="btn btn-ghost" style={{ float: "right", color: bookmarked ? "var(--accent-light)" : "var(--text-muted)" }}>
        {bookmarked ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
      </button>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
        <div style={{ display: "flex", gap: "0.875rem", flex: 1 }}>
          {job.company_logo && <img src={job.company_logo} alt={job.company} loading="lazy" style={{ width: "42px", height: "42px", borderRadius: "10px", objectFit: "contain", background: "white", padding: "3px" }} onError={(e) => { e.target.style.display = "none"; }} />}
          <div>
            <h3 style={{ fontSize: "1.05rem", fontWeight: 700 }}>{job.title}</h3>
            <p className="text-secondary" style={{ fontSize: "0.8rem" }}>{job.company} &bull; {loc}</p>
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: "1.15rem", fontWeight: 800, color: scoreColor }}>{visibleScore}%</div>
          <div style={{ fontSize: "0.6rem", color: "var(--text-muted)" }}>Match</div>
        </div>
      </div>
      <p className="text-secondary" style={{ fontSize: "0.85rem", lineHeight: 1.6 }}>{excerpt}</p>
      <details className="match-explanation">
        <summary><Sparkles size={14} /> Why this match?</summary>
        <div className="match-explanation-content">
          <span><strong>Skill fit:</strong> {result.breakdown?.skills ?? 0}% ({result.matchedSkills?.length || 0} of {result.breakdown?.requiredSkillCount || 0} listed skills found)</span>
          <span><strong>Experience fit:</strong> {result.experience_note}</span>
          <span><strong>Resume wording overlap:</strong> {result.breakdown?.tfidf ?? 0}%</span>
          {result.matchedSkills?.length > 0 && <span><strong>Matched:</strong> {result.matchedSkills.slice(0, 6).join(", ")}</span>}
          {result.missingSkills?.length > 0 && <span><strong>Skills to build:</strong> {result.missingSkills.slice(0, 4).join(", ")}</span>}
        </div>
      </details>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
          {job.source_region === "India" && <span className="badge badge-accent">India</span>}
          {result.entry_level_fit && <span className="badge badge-accent">Entry-level fit</span>}
          {job.duplicateCount > 0 && <span className="badge badge-warning" title={`Same role, company, and location also appear on ${job.duplicateSources?.join(', ') || 'another listing'}.`}>
            Possible duplicate · {job.duplicateCount + 1} listings
          </span>}
          <span className="badge badge-muted">{job.source}</span>
          {job.provider && job.provider !== job.source && <span className="badge badge-muted">via {job.provider}</span>}
          {job.job_type && <span className="badge badge-muted">{job.job_type}</span>}
          {job.salary && <span style={{ fontSize: "0.8rem", color: "var(--success)", fontWeight: 700 }}>{job.salary}</span>}
          {timeAgo && <span style={{ display: "flex", gap: "0.25rem", alignItems: "center", fontSize: "0.7rem", color: "var(--text-muted)" }}><Calendar size={11} /> {timeAgo}</span>}
          {ageDays !== null && ageDays >= 30 && <span className="badge badge-warning" title="Posted at least 30 days ago. Confirm it is still open on the employer's site.">Older listing</span>}
          {checkedAgo && <span className="feed-check-time" title="When SmartHire last fetched this listing from its source"><RefreshCw size={11} /> Checked {checkedAgo}</span>}
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button className="btn btn-secondary btn-sm" onClick={onAssist}><Sparkles size={13} /> Assist</button>
          <a href={job.apply_url} target="_blank" rel="noopener noreferrer" className={"btn btn-sm " + (isApplied ? "btn-secondary" : "btn-primary")} style={{ textDecoration: "none" }} onClick={handleApply}>
            <ExternalLink size={13} /> {isApplied ? "Applied" : "Apply Direct"}
          </a>
        </div>
      </div>
    </div>
  );
}
