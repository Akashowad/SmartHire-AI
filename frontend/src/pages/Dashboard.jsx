import React, { useEffect, useMemo, useState } from 'react';
import { BriefcaseBusiness, CalendarDays, IndianRupee, MapPin, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext';
import JobCard from '../components/JobCard';
import UploadModal from '../components/UploadModal';
import ApplicationAssistant from '../components/ApplicationAssistant';
import { apiClient } from '../api';
import { calculateMatchScore } from '../utils/matchingEngine';

const jobTypeOptions = [
  { value: '', label: 'Any type' },
  { value: 'Full-time', label: 'Full-time' },
  { value: 'Contract', label: 'Contract' },
  { value: 'freelance', label: 'Freelance' },
];

const datePostedOptions = [
  { value: '', label: 'Any date' },
  { value: '1d', label: 'Last 24 hours' },
  { value: '3d', label: 'Last 3 days' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
];

const sortOptions = [
  { value: 'match', label: 'Best match' },
  { value: 'newest', label: 'Newest' },
  { value: 'salary', label: 'Salary signal' },
  { value: 'company', label: 'Company A-Z' },
];

const popularLocations = ['Remote', 'India', 'Bengaluru', 'Bangalore', 'Delhi', 'Mumbai', 'Hyderabad', 'Pune', 'Chennai', 'Kolkata', 'Jaipur', 'Ahmedabad', 'Noida'];
const careerLevelOptions = [
  { value: '', label: 'All experience levels' },
  { value: 'internship', label: 'Internships' },
  { value: 'graduate', label: 'Graduate / trainee' },
  { value: 'no-experience', label: 'No experience required' },
];
const workModeOptions = [
  { value: '', label: 'Any work mode' },
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'on-site', label: 'On-site' },
];

function getWorkMode(job) {
  const explicit = String(job.work_mode || '').toLowerCase();
  if (['remote', 'hybrid', 'on-site'].includes(explicit)) return explicit;
  if (explicit === 'onsite') return 'on-site';
  const text = `${job.title || ''} ${job.location || ''} ${job.job_type || ''}`.toLowerCase();
  if (/\bhybrid\b/.test(text)) return 'hybrid';
  if (/\b(remote|work from home|work-from-home|wfh)\b/.test(text)) return 'remote';
  if (/\b(on[ -]?site|in[ -]?office|office[ -]?based)\b/.test(text)) return 'on-site';
  return '';
}

function matchesCareerLevel(job, level) {
  if (!level) return true;
  const role = `${job.title || ''} ${job.category || ''} ${job.job_type || ''}`.toLowerCase();
  const text = `${role} ${job.description || ''} ${job.excerpt || ''}`;
  if (level === 'internship') return /\b(intern(ship)?|co[ -]?op|placement student)\b/.test(role);
  if (level === 'graduate') return /\b(graduate|new grad|campus hire|trainee|apprentice)\b/.test(role);
  return /\b(no|without|zero|0)\s+(?:prior\s+)?experience\b|\b0\s*[-–]\s*1\s+years?\b|\b(entry[ -]?level|fresher)\b/.test(text);
}

export default function Dashboard() {
  const {
    jobs,
    fetchJobs,
    resumeData,
    updateResume,
    clearResume,
    applications,
    fetchApplications,
    loading,
    error,
  } = useApp();

  const [selectedJob, setSelectedJob] = useState(null);
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState('');
  const [datePosted, setDatePosted] = useState('');
  const [minSalary, setMinSalary] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [careerLevel, setCareerLevel] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [sortBy, setSortBy] = useState('match');
  const [isApplyingAll, setIsApplyingAll] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileSkillsDraft, setProfileSkillsDraft] = useState('');
  const [profileIsFresherDraft, setProfileIsFresherDraft] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    if (resumeData) {
      // Fetch broadly, then let the full resume determine ranking across roles.
      fetchJobs('', location, { jobType, datePosted, minSalary });
      fetchApplications();
    }
  }, [resumeData?.id]);

  const analyzedJobs = useMemo(() => {
    const signature = (job) => [job.title, job.company, job.location]
      .map((part) => String(part || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim())
      .join('|');
    const groups = new Map();
    jobs.forEach((job) => {
      const key = signature(job);
      if (!job.title || !job.company || !job.location) return;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(job);
    });

    return jobs.map((job) => {
      const copies = groups.get(signature(job)) || [];
      const duplicateSources = [...new Set(copies.filter((copy) => copy.id !== job.id).map((copy) => copy.source).filter(Boolean))];
      return {
        ...job,
        duplicateCount: Math.max(0, copies.length - 1),
        duplicateSources,
        matchResult: calculateMatchScore(resumeData, job),
      };
    });
  }, [jobs, resumeData]);

  const runSearch = (nextKeyword = keyword, nextLocation = location) => {
    fetchJobs(nextKeyword.trim(), nextLocation.trim(), { jobType, datePosted, minSalary });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    runSearch();
  };

  const handleClearSearch = () => {
    setKeyword('');
    setLocation('');
    setJobType('');
    setDatePosted('');
    setMinSalary('');
    setSourceFilter('');
    setCareerLevel('');
    setWorkMode('');
    setSortBy('match');
    fetchJobs('', '', {});
  };

  const handleSkillSearch = (skill) => {
    setKeyword(skill);
    runSearch(skill, location);
  };

  const startProfileEdit = () => {
    setProfileSkillsDraft((resumeData.extracted_skills || []).join(', '));
    setProfileIsFresherDraft(Boolean(resumeData.is_fresher || resumeData.career_stage === 'fresher'));
    setProfileError('');
    setEditingProfile(true);
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    const extracted_skills = [...new Set(profileSkillsDraft.split(',').map((skill) => skill.trim()).filter(Boolean))];
    setProfileSaving(true);
    setProfileError('');
    try {
      const updated = await apiClient(`/resumes/${encodeURIComponent(resumeData.id)}`, {
        method: 'PATCH',
        body: { extracted_skills, is_fresher: profileIsFresherDraft },
      });
      updateResume(updated);
      setEditingProfile(false);
    } catch (err) {
      setProfileError(err.message || 'Could not save profile changes.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleAutoApplyAll = async () => {
    const appliedIds = new Set(applications.map((a) => a.job_id));
    const toApply = sortedJobs.filter((j) => !appliedIds.has(j.id)).slice(0, 3);

    if (toApply.length === 0) return;

    setIsApplyingAll(true);
    for (const job of toApply) {
      try {
        await apiClient(`/applications/apply?resume_id=${resumeData.id}&job_id=${job.id}`, { method: 'POST' });
      } catch (err) {
        console.error(err);
      }
    }
    setIsApplyingAll(false);
    fetchApplications();
  };

  if (!resumeData) {
    return <UploadModal />;
  }

  const availableSources = [...new Set(analyzedJobs.map((job) => job.source).filter(Boolean))].sort();
  const sourceFilteredJobs = sourceFilter
    ? analyzedJobs.filter((job) => job.source === sourceFilter)
    : analyzedJobs;
  const careerFilteredJobs = sourceFilteredJobs
    .filter((job) => matchesCareerLevel(job, careerLevel))
    .filter((job) => !workMode || getWorkMode(job) === workMode);
  const sortedJobs = [...careerFilteredJobs].sort((a, b) => {
    if (sortBy === 'newest') {
      return new Date(b.publication_date || 0) - new Date(a.publication_date || 0);
    }
    if (sortBy === 'salary') {
      const getSalaryScore = (job) => {
        const nums = String(job.salary || '').match(/\d+/g);
        return nums ? Math.max(...nums.map(Number)) : 0;
      };
      return getSalaryScore(b) - getSalaryScore(a);
    }
    if (sortBy === 'company') {
      return String(a.company || '').localeCompare(String(b.company || ''));
    }
    return b.matchResult.match_percentage - a.matchResult.match_percentage;
  });

  const skillSuggestions = (resumeData?.extracted_skills || []).slice(0, 8);
  const activeFilterCount = [keyword, location, jobType, datePosted, minSalary, sourceFilter, careerLevel, workMode].filter(Boolean).length;

  return (
    <div className="animate-fade-in dashboard-grid">
      {resumeData && <aside className="sidebar">
        <div className="glass-panel profile-section">
          <div className="flex-between mb-2">
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>AI Profile</h3>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <button onClick={editingProfile ? () => setEditingProfile(false) : startProfileEdit} className="btn btn-secondary btn-sm">
                {editingProfile ? 'Cancel' : 'Edit'}
              </button>
              <button onClick={clearResume} className="btn btn-secondary btn-sm">Reset</button>
            </div>
          </div>
          <p className="text-secondary" style={{ fontSize: '0.9rem' }}>{resumeData.original_filename}</p>

          {editingProfile ? (
            <form className="profile-edit-form" onSubmit={saveProfile}>
              <label>
                <span>Skills, separated by commas</span>
                <textarea rows={4} value={profileSkillsDraft} onChange={(e) => setProfileSkillsDraft(e.target.value)} placeholder="React, Python, SQL" />
              </label>
              <label className="profile-fresher-toggle">
                <input type="checkbox" checked={profileIsFresherDraft} onChange={(e) => setProfileIsFresherDraft(e.target.checked)} />
                <span>I'm a fresher or recent graduate</span>
              </label>
              {profileError && <p role="alert" className="profile-edit-error">{profileError}</p>}
              <button className="btn btn-primary btn-sm" type="submit" disabled={profileSaving}>
                {profileSaving ? 'Saving…' : 'Save profile'}
              </button>
            </form>
          ) : (
            <>
              <div className="mt-2 flex-col gap-1">
                <h4 className="text-muted" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Extracted Skills</h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {skillSuggestions.map((skill) => (
                    <button key={skill} className="skill-chip" type="button" onClick={() => handleSkillSearch(skill)}>
                      {skill}
                    </button>
                  ))}
                </div>
              </div>
              <p className="profile-career-stage">{resumeData.is_fresher || resumeData.career_stage === 'fresher' ? 'Fresher / recent graduate profile' : 'Experienced profile'}</p>
            </>
          )}
        </div>

        <div className="glass-panel stats-section">
          <h4 className="text-muted mb-1" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>Applications Sent</h4>
          <div className="stats-number">{applications.length}</div>
        </div>
      </aside>}

      <main className="flex-col gap-2">
        <header className="flex-between mb-1" style={{ flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.8rem', fontWeight: 700 }}>Opportunity Feed</h2>
            <p className="text-secondary">{careerFilteredJobs.length} live listings from connected job sources</p>
          </div>
          {resumeData && <button
            className="btn btn-primary"
            onClick={handleAutoApplyAll}
            disabled={isApplyingAll || jobs.length === 0}
            style={{ whiteSpace: 'nowrap' }}
          >
            {isApplyingAll ? <div className="spinner" style={{ width: '14px', height: '14px' }} /> : <BriefcaseBusiness size={16} />}
            {isApplyingAll ? 'Applying...' : 'Auto-Apply Top Matches'}
          </button>}
        </header>

        <form onSubmit={handleSearch} className="advanced-search glass-panel">
          <div className="search-head">
            <div>
              <div className="search-title">
                <SlidersHorizontal size={16} />
                Smart job search
              </div>
              <p className="text-secondary" style={{ fontSize: '0.82rem' }}>
                Search by role, skill, company, location, job type, date, and salary signal.
              </p>
            </div>
            <span className="badge badge-accent">{activeFilterCount} active</span>
          </div>

          <div className="search-fields">
            <label className="search-input-group">
              <span><Search size={16} /></span>
              <input
                list="job-keyword-suggestions"
                type="text"
                placeholder="Role, skill, company, or keyword"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
              <datalist id="job-keyword-suggestions">
                {skillSuggestions.map((skill) => <option key={skill} value={skill} />)}
                <option value="Frontend Developer" />
                <option value="Python Developer" />
                <option value="Content Writer" />
                <option value="Product Manager" />
                <option value="Data Analyst" />
              </datalist>
            </label>

            <label className="search-input-group">
              <span><MapPin size={16} /></span>
              <input
                list="job-location-suggestions"
                type="text"
                placeholder="Remote, India, city, or timezone"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
              <datalist id="job-location-suggestions">
                {popularLocations.map((loc) => <option key={loc} value={loc} />)}
              </datalist>
            </label>
          </div>

          <div className="filter-grid">
            <label className="filter-field">
              <span><BriefcaseBusiness size={14} /> Type</span>
              <select value={jobType} onChange={(e) => setJobType(e.target.value)}>
                {jobTypeOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>

            <label className="filter-field">
              <span><CalendarDays size={14} /> Posted</span>
              <select value={datePosted} onChange={(e) => setDatePosted(e.target.value)}>
                {datePostedOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>

            <label className="filter-field">
              <span><IndianRupee size={14} /> Min salary</span>
              <input
                type="number"
                min="0"
                step="1000"
                placeholder="Optional"
                value={minSalary}
                onChange={(e) => setMinSalary(e.target.value)}
              />
            </label>

            <label className="filter-field">
              <span><BriefcaseBusiness size={14} /> Source</span>
              <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
                <option value="">All sources</option>
                {availableSources.map((source) => (
                  <option key={source} value={source}>{source}</option>
                ))}
              </select>
            </label>

            <label className="filter-field">
              <span><BriefcaseBusiness size={14} /> Career level</span>
              <select value={careerLevel} onChange={(e) => setCareerLevel(e.target.value)}>
                {careerLevelOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>

            <label className="filter-field">
              <span><MapPin size={14} /> Work mode</span>
              <select value={workMode} onChange={(e) => setWorkMode(e.target.value)}>
                {workModeOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>

            <label className="filter-field">
              <span><SlidersHorizontal size={14} /> Sort</span>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
          </div>

          {skillSuggestions.length > 0 && (
            <div className="skill-quick-search">
              <span className="text-muted">Quick skills:</span>
              {skillSuggestions.map((skill) => (
                <button type="button" key={skill} className="skill-chip" onClick={() => handleSkillSearch(skill)}>
                  {skill}
                </button>
              ))}
            </div>
          )}

          <div className="search-actions">
            <button type="button" className="btn btn-secondary" onClick={handleClearSearch}>
              <RotateCcw size={16} />
              Clear
            </button>
            <button type="submit" className="btn btn-primary search-btn">
              <Search size={16} />
              Find Jobs
            </button>
          </div>
        </form>

        {loading ? (
          <div className="flex-col flex-center" style={{ minHeight: '400px', gap: '1rem' }}>
            <div className="spinner" style={{ width: '40px', height: '40px', borderWidth: '4px' }} />
            <p className="text-secondary animate-pulse">Scanning live job boards...</p>
          </div>
        ) : error ? (
          <div className="glass-panel text-center" style={{ padding: '4rem', border: '1px solid var(--danger)' }}>
            <h3 className="mt-1">{error}</h3>
            <button onClick={() => runSearch()} className="btn btn-secondary mt-2">Retry Connection</button>
          </div>
        ) : (
          <div className="flex-col gap-2">
            {careerFilteredJobs.length === 0 ? (
              <div className="glass-panel text-center" style={{ padding: '4rem' }}>
                <Search size={36} style={{ color: 'var(--text-muted)' }} />
                <h3 className="mt-1">No matching jobs found</h3>
                <p className="text-secondary">Try another career level or adjust your search and location filters.</p>
              </div>
            ) : (
              sortedJobs.map((job) => (
                <JobCard key={job.id} job={job} matchResult={job.matchResult} onAssist={() => setSelectedJob(job)} />
              ))
            )}
          </div>
        )}
      </main>

      {selectedJob && (
        <ApplicationAssistant
          job={selectedJob}
          resumeText={resumeData.text_content}
          resumeId={resumeData.id}
          onClose={() => setSelectedJob(null)}
        />
      )}
    </div>
  );
}
