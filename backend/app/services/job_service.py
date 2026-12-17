import httpx
import logging
import re
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from typing import Optional, List, Dict
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from app.core.config import settings

logger = logging.getLogger(__name__)

# In-memory cache
_cache: Dict[str, dict] = {}
CACHE_TTL_SECONDS = 600

# API URLs and Keys
REMOTIVE_API_URL = "https://remotive.com/api/remote-jobs"
ARBEITNOW_API_URL = "https://www.arbeitnow.com/api/job-board-api"
JSEARCH_API_URL = "https://jsearch.p.rapidapi.com/search"
ADZUNA_API_URL = "https://api.adzuna.com/v1/api/jobs"
JSEARCH_API_KEY = settings.JSEARCH_API_KEY if hasattr(settings, 'JSEARCH_API_KEY') else None
ADZUNA_APP_ID = settings.ADZUNA_APP_ID if hasattr(settings, 'ADZUNA_APP_ID') else None
ADZUNA_APP_KEY = settings.ADZUNA_APP_KEY if hasattr(settings, 'ADZUNA_APP_KEY') else None

def _build_cache_key(
    keyword: Optional[str],
    location: Optional[str],
    job_type: Optional[str] = None,
    date_posted: Optional[str] = None,
    min_salary: Optional[int] = None,
) -> str:
    return "|".join([
        (keyword or "").lower().strip(),
        (location or "").lower().strip(),
        (job_type or "").lower().strip(),
        (date_posted or "").lower().strip(),
        str(min_salary or ""),
    ])

def _is_cache_valid(key: str) -> bool:
    if key not in _cache:
        return False
    cached_at = _cache[key].get("cached_at")
    return cached_at and (datetime.utcnow() - cached_at).total_seconds() < CACHE_TTL_SECONDS

def _extract_skills_from_tags(tags: List[str]) -> List[str]:
    skill_map = {
        "python": "Python", "java": "Java", "javascript": "Javascript",
        "react": "React", "react js": "React", "react native": "React Native",
        "node.js": "Node.js", "angular": "Angular", "vue": "Vue",
        "typescript": "Typescript", "aws": "AWS", "azure": "Azure", "gcp": "GCP",
        "docker": "Docker", "kubernetes": "Kubernetes", "sql": "SQL",
        "mongodb": "MongoDB", "postgresql": "PostgreSQL", "mysql": "MySQL",
        "machine learning": "Machine Learning", "ai/ml": "Machine Learning",
        "data science": "Data Science", "nlp": "NLP", "tensorflow": "TensorFlow",
        "pytorch": "PyTorch", "flask": "Flask", "django": "Django",
        "fastapi": "FastAPI", "html": "HTML", "css": "CSS", "git": "Git"
    }
    skills = []
    seen = set()
    for tag in tags:
        normalized = tag.lower().strip()
        if normalized in skill_map and skill_map[normalized] not in seen:
            skills.append(skill_map[normalized])
            seen.add(skill_map[normalized])
    return skills

def _transform_remotive_job(job: dict) -> dict:
    tags = job.get("tags") or []
    skills = _extract_skills_from_tags(tags)
    pub_date = job.get("publication_date") or datetime.utcnow().isoformat()
    description = _clean_html(job.get("description") or "")

    return {
        "id": str(job.get("id", uuid.uuid4())),
        "title": job.get("title") or "Untitled Position",
        "company": job.get("company_name") or "Unknown Company",
        "company_logo": job.get("company_logo", ""),
        "description": description,
        "excerpt": description[:300] + "...",
        "location": job.get("candidate_required_location") or "Worldwide",
        "publication_date": pub_date,
        "skills_required": skills,
        "apply_url": job.get("url", ""),
        "category": job.get("category", ""),
        "job_type": "Full-time" if job.get("job_type") == "full_time" else job.get("job_type", ""),
        "salary": job.get("salary", ""),
        "source": "Remotive",
        "provider": "Remotive",
        "source_region": "Global",
        "work_mode": "Remote",
    }

def _transform_jsearch_job(job: dict) -> dict:
    """Transform JSearch API job data to our format."""
    required_skills = job.get("job_required_skills") or []
    if isinstance(required_skills, str):
        skills = [skill.strip() for skill in required_skills.split(",") if skill.strip()]
    else:
        skills = [str(skill).strip() for skill in required_skills if str(skill).strip()]

    publisher = str(job.get("job_publisher") or "JSearch").strip()
    job_country = job.get("job_country") or "India"
    city = job.get("job_city") or ""
    location = f"{city}, {job_country}" if city else job_country
    description = _clean_html(job.get("job_description") or "")

    return {
        "id": str(job.get("job_id", uuid.uuid4())),
        "title": job.get("job_title") or "Untitled Position",
        "company": job.get("employer_name") or "Unknown Company",
        "company_logo": job.get("employer_logo", ""),
        "description": description,
        "excerpt": description[:300] + "...",
        "location": location,
        "publication_date": job.get("job_posted_at_datetime_utc") or datetime.utcnow().isoformat(),
        "skills_required": skills,
        "apply_url": job.get("job_apply_link", ""),
        "category": job.get("job_employment_type", ""),
        "job_type": job.get("job_employment_type", ""),
        "salary": f"{job.get('job_min_salary')} - {job.get('job_max_salary')}" if job.get("job_min_salary") else "",
        "source": publisher,
        "provider": "JSearch",
        "source_region": "India" if str(job_country).lower() in {"india", "in"} else "Global",
        "work_mode": _infer_work_mode(f"{job.get('job_title', '')} {description}", remote=bool(job.get("job_is_remote"))),
    }

def _transform_adzuna_job(job: dict) -> dict:
    """Transform Adzuna API job data to our format."""
    tags = job.get("tags") or []
    skills = [tag.strip() for tag in tags if isinstance(tag, str) and tag.strip()]
    company = job.get("company") or {}
    location = job.get("location") or {}
    category = job.get("category") or {}
    description = _clean_html(job.get("description") or "")

    return {
        "id": str(job.get("id", uuid.uuid4())),
        "title": job.get("title") or "Untitled Position",
        "company": company.get("display_name") or "Unknown Company",
        "company_logo": "",
        "description": description,
        "excerpt": description[:300] + "...",
        "location": location.get("display_name") or "India",
        "publication_date": job.get("created") or datetime.utcnow().isoformat(),
        "skills_required": skills,
        "apply_url": job.get("redirect_url", ""),
        "category": category.get("label") or job.get("contract_type", ""),
        "job_type": "Contract" if job.get("contract_type") == "contract" else "Full-time",
        "salary": f"{job.get('salary_min')} - {job.get('salary_max')}" if job.get("salary_min") else "",
        "source": "Adzuna",
        "provider": "Adzuna",
        "source_region": "India",
        "work_mode": _infer_work_mode(f"{job.get('title', '')} {description} {location.get('display_name', '')}"),
    }

def _transform_arbeitnow_job(job: dict) -> dict:
    """Transform Arbeitnow public job data to our format."""
    tags = job.get("tags") or []
    job_types = job.get("job_types") or []
    created_at = job.get("created_at")
    publication_date = datetime.utcfromtimestamp(created_at).isoformat() if created_at else datetime.utcnow().isoformat()

    return {
        "id": f"arbeitnow-{job.get('slug') or uuid.uuid4()}",
        "title": job.get("title", "Untitled Position"),
        "company": job.get("company_name", "Unknown Company"),
        "company_logo": "",
        "description": _clean_html(job.get("description", "")),
        "excerpt": _clean_html(job.get("description", ""))[:300] + "...",
        "location": job.get("location") or ("Remote" if job.get("remote") else "Worldwide"),
        "publication_date": publication_date,
        "skills_required": _extract_skills_from_tags(tags),
        "apply_url": job.get("url", ""),
        "category": ", ".join(job_types),
        "job_type": job_types[0] if job_types else ("Remote" if job.get("remote") else ""),
        "salary": "",
        "source": "Arbeitnow",
        "provider": "Arbeitnow",
        "source_region": "Global",
        "work_mode": _infer_work_mode(
            f"{job.get('title', '')} {job.get('location', '')} {job.get('description', '')}",
            remote=bool(job.get("remote")),
        ),
    }

def _clean_html(html_text: str) -> str:
    import re
    clean = re.sub(r'<[^>]+>', ' ', html_text)
    return re.sub(r'\s+', ' ', clean).strip()

def _infer_work_mode(text: str, remote: bool = False) -> Optional[str]:
    if remote:
        return "Remote"
    content = str(text or "")
    if re.search(r"\bhybrid\b", content, re.IGNORECASE):
        return "Hybrid"
    if re.search(r"\b(remote|work from home|work-from-home|wfh)\b", content, re.IGNORECASE):
        return "Remote"
    if re.search(r"\b(on[ -]?site|in[ -]?office|office[ -]?based)\b", content, re.IGNORECASE):
        return "On-site"
    return None

def _fetch_jsearch_jobs(keyword: Optional[str] = None, location: Optional[str] = "India") -> List[dict]:
    """Fetch jobs from JSearch API (includes Indian jobs)."""
    if not JSEARCH_API_KEY:
        logger.warning("JSearch API key not configured")
        return []

    try:
        querystring = {
            "query": f"{keyword or 'developer'} in {location or 'India'}",
            "page": "1",
            "num_pages": "1",
            "country": "IN"  # India specific
        }

        headers = {
            "X-RapidAPI-Key": JSEARCH_API_KEY,
            "X-RapidAPI-Host": "jsearch.p.rapidapi.com"
        }

        logger.info(f"Fetching jobs from JSearch API: {querystring['query']}")
        response = httpx.get(
            JSEARCH_API_URL,
            headers=headers,
            params=querystring,
            timeout=30.0,
        )
        response.raise_for_status()
        data = response.json()

        if data.get("status") == "OK":
            jobs = [_transform_jsearch_job(job) for job in data.get("data", [])]
            return jobs
        else:
            logger.error(f"JSearch API error: {data}")
            return []
    except Exception as e:
        logger.error(f"Failed to fetch from JSearch API: {e}")
        return []

def _fetch_adzuna_jobs(keyword: Optional[str] = None, location: Optional[str] = "India") -> List[dict]:
    """Fetch jobs from Adzuna API (Indian jobs)."""
    if not ADZUNA_APP_ID or not ADZUNA_APP_KEY:
        logger.warning("Adzuna API credentials not configured")
        return []

    try:
        # Adzuna uses country-specific endpoints
        url = f"{ADZUNA_API_URL}/in/search/1"
        params = {
            "app_id": ADZUNA_APP_ID,
            "app_key": ADZUNA_APP_KEY,
            "results_per_page": 20,
            "what": keyword or "developer",
            "where": location or "India"
        }

        logger.info(f"Fetching jobs from Adzuna API: {params['what']} in {params['where']}")
        response = httpx.get(url, params=params, timeout=15.0)
        response.raise_for_status()
        data = response.json()

        jobs = [_transform_adzuna_job(job) for job in data.get("results", [])]
        return jobs
    except Exception as e:
        # Adzuna authenticates with query parameters; exception strings can include them.
        logger.error("Failed to fetch from Adzuna API (%s)", type(e).__name__)
        return []

def _fetch_arbeitnow_jobs(keyword: Optional[str] = None) -> List[dict]:
    """Fetch jobs from Arbeitnow's public job board API."""
    try:
        logger.info("Fetching jobs from Arbeitnow API")
        response = httpx.get(
            ARBEITNOW_API_URL,
            headers={"User-Agent": f"{settings.PROJECT_NAME}/{settings.VERSION}"},
            timeout=15.0,
        )
        response.raise_for_status()
        raw_jobs = response.json().get("data", [])
        jobs = [_transform_arbeitnow_job(job) for job in raw_jobs]

        if keyword:
            search = keyword.lower().strip()
            jobs = [
                job for job in jobs
                if search in " ".join([
                    job.get("title", ""),
                    job.get("company", ""),
                    job.get("location", ""),
                    job.get("description", ""),
                    " ".join(job.get("skills_required", [])),
                    job.get("category", ""),
                ]).lower()
            ]

        return jobs
    except Exception as e:
        logger.error(f"Failed to fetch from Arbeitnow API: {e}")
        return []

def _salary_max_value(salary: str) -> Optional[int]:
    import re
    if not salary:
        return None
    numbers = [int(match.replace(",", "")) for match in re.findall(r"\d[\d,]*", str(salary))]
    return max(numbers) if numbers else None

def _canonical_apply_url(url: str) -> str:
    if not url:
        return ""
    parts = urlsplit(url.strip())
    if not parts.netloc:
        return url.strip().lower()
    query = urlencode([
        (key, value)
        for key, value in parse_qsl(parts.query, keep_blank_values=True)
        if not key.lower().startswith("utm_") and key.lower() not in {"ref", "source"}
    ])
    return urlunsplit((parts.scheme.lower(), parts.netloc.lower(), parts.path.rstrip("/"), query, ""))

def fetch_recent_jobs(
    location: Optional[str] = None,
    keyword: Optional[str] = None,
    job_type: Optional[str] = None,
    date_posted: Optional[str] = None,
    min_salary: Optional[int] = None,
) -> List[dict]:
    """Fetches real job listings from multiple sources including Indian jobs with caching and logging."""
    cache_key = _build_cache_key(keyword, location, job_type, date_posted, min_salary)

    if _is_cache_valid(cache_key):
        logger.info(f"Returning cached jobs for key: {cache_key}")
        return _cache[cache_key]["jobs"]

    try:
        logger.info(f"Fetching live opportunities for {keyword or 'all roles'}")
        india_locations = {
            "india", "bengaluru", "bangalore", "delhi", "mumbai", "hyderabad",
            "pune", "chennai", "kolkata", "noida", "gurugram", "gurgaon",
            "ahmedabad", "jaipur", "kochi", "coimbatore",
        }
        location_key = (location or "").lower().strip()
        include_india = not location_key or any(city in location_key for city in india_locations)

        sources = [
            ("Remotive", _fetch_remotive_jobs, (keyword, location)),
            ("Arbeitnow", _fetch_arbeitnow_jobs, (keyword,)),
        ]
        if include_india:
            india_location = location or "India"
            sources.extend([
                ("JSearch", _fetch_jsearch_jobs, (keyword, india_location)),
                ("Adzuna", _fetch_adzuna_jobs, (keyword, india_location)),
            ])

        # Query independent providers together so one slow source does not hold up the feed.
        with ThreadPoolExecutor(max_workers=len(sources)) as executor:
            futures = [executor.submit(fetcher, *args) for _, fetcher, args in sources]
            source_results = [future.result() for future in futures]

        all_jobs = [job for source_jobs in source_results for job in source_jobs]

        # Remove exact IDs and provider copies of the same application link.
        seen_ids = set()
        seen_urls = set()
        unique_jobs = []
        for job in all_jobs:
            job_id = job.get("id")
            apply_url = _canonical_apply_url(job.get("apply_url", ""))
            if job_id in seen_ids or (apply_url and apply_url in seen_urls):
                continue
            if job_id:
                seen_ids.add(job_id)
            if apply_url:
                seen_urls.add(apply_url)
            unique_jobs.append(job)

        # Apply location filter if specified. India-only providers have a reliable
        # source_region; global remote boards must not leak into an India search.
        if location:
            loc_lower = location.lower().strip()
            if "india" in loc_lower:
                unique_jobs = [
                    job for job in unique_jobs
                    if str(job.get("source_region", "")).lower() == "india"
                    or "india" in str(job.get("location", "")).lower()
                ]
            else:
                city_aliases = {"bangalore": "bengaluru", "bengaluru": "bangalore"}
                location_terms = {loc_lower, city_aliases.get(loc_lower, loc_lower)}
                unique_jobs = [
                    job for job in unique_jobs
                    if any(term in str(job.get("location", "")).lower() for term in location_terms)
                ]

        if job_type:
            job_type_lower = job_type.lower().strip()
            unique_jobs = [j for j in unique_jobs if job_type_lower in (j.get("job_type") or j.get("category") or "").lower()]

        if min_salary:
            unique_jobs = [
                j for j in unique_jobs
                if _salary_max_value(j.get("salary", "")) is None or _salary_max_value(j.get("salary", "")) >= min_salary
            ]

        if date_posted:
            days_map = {"1d": 1, "3d": 3, "7d": 7, "14d": 14, "30d": 30}
            max_days = days_map.get(date_posted)
            if max_days:
                cutoff = datetime.utcnow() - timedelta(days=max_days)
                filtered_jobs = []
                for job in unique_jobs:
                    raw_date = job.get("publication_date")
                    if not raw_date:
                        filtered_jobs.append(job)
                        continue
                    try:
                        posted_at = datetime.fromisoformat(raw_date.replace("Z", "+00:00")).replace(tzinfo=None)
                    except ValueError:
                        filtered_jobs.append(job)
                        continue
                    if posted_at >= cutoff:
                        filtered_jobs.append(job)
                unique_jobs = filtered_jobs

        # Sort by publication date (newest first)
        unique_jobs.sort(key=lambda x: x.get("publication_date") or "", reverse=True)

        # Interleave providers so one large source cannot crowd out every other feed.
        jobs_by_provider: Dict[str, List[dict]] = {}
        for job in unique_jobs:
            provider = job.get("provider") or job.get("source") or "Other"
            jobs_by_provider.setdefault(provider, []).append(job)

        balanced_jobs = []
        provider_names = list(jobs_by_provider)
        provider_offsets = {provider: 0 for provider in provider_names}
        while len(balanced_jobs) < 50:
            added = False
            for provider in provider_names:
                offset = provider_offsets[provider]
                provider_jobs = jobs_by_provider[provider]
                if offset < len(provider_jobs):
                    balanced_jobs.append(provider_jobs[offset])
                    provider_offsets[provider] += 1
                    added = True
                    if len(balanced_jobs) == 50:
                        break
            if not added:
                break

        unique_jobs = sorted(
            balanced_jobs,
            key=lambda job: job.get("publication_date") or "",
            reverse=True,
        )

        checked_at = datetime.utcnow().isoformat()
        for job in unique_jobs:
            job["last_checked_at"] = checked_at

        _cache[cache_key] = {"jobs": unique_jobs, "cached_at": datetime.utcnow()}
        logger.info(f"Successfully fetched {len(unique_jobs)} unique jobs from {len(all_jobs)} total jobs")
        return unique_jobs

    except Exception as e:
        logger.error(f"Failed to fetch jobs: {e}")
        return _cache.get(cache_key, {}).get("jobs", [])

def _fetch_remotive_jobs(keyword: Optional[str] = None, location: Optional[str] = None) -> List[dict]:
    """Fetch jobs from Remotive API."""
    try:
        params = {"limit": 20}
        if keyword:
            params["search"] = keyword

        response = httpx.get(
            REMOTIVE_API_URL,
            params=params,
            headers={"User-Agent": f"{settings.PROJECT_NAME}/{settings.VERSION}"},
            timeout=15.0,
        )
        response.raise_for_status()
        raw_jobs = response.json().get("jobs", [])
        jobs = [_transform_remotive_job(j) for j in raw_jobs]
        return jobs
    except Exception as e:
        logger.error(f"Failed to fetch from Remotive API: {e}")
        return []
