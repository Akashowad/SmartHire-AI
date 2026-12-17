/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiClient, fetchRealJobs } from '../api';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [jobs, setJobs] = useState([]);
  const [resumeData, setResumeData] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Persistence: Load resume from localStorage on mount
  useEffect(() => {
    const savedResume = localStorage.getItem('smarthire_resume');
    if (savedResume) {
      setResumeData(JSON.parse(savedResume));
    }
  }, []);

  const updateResume = (data) => {
    setResumeData(data);
    localStorage.setItem('smarthire_resume', JSON.stringify(data));
  };

  const clearResume = () => {
    setResumeData(null);
    localStorage.removeItem('smarthire_resume');
  };

  const fetchJobs = async (keyword = '', location = '', filters = {}) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (keyword) params.set('keyword', keyword);
      if (location) params.set('location', location);
      if (filters.jobType) params.set('jobType', filters.jobType);
      if (filters.datePosted) params.set('datePosted', filters.datePosted);
      if (filters.minSalary) params.set('minSalary', filters.minSalary);

      const data = await apiClient(`/jobs/?${params.toString()}`);
      if (Array.isArray(data) && data.length > 0) {
        setJobs(data);
        return;
      }

      const liveJobs = await fetchRealJobs(keyword, location, filters);
      setJobs(liveJobs);
      if (liveJobs.length === 0) {
        setError('No real jobs found from live sources. Try a broader keyword like React, Python, or remote.');
      }
    } catch (err) {
      console.warn('Backend unavailable, trying browser live job sources:', err);
      try {
        const liveJobs = await fetchRealJobs(keyword, location, filters);
        setJobs(liveJobs);
        setError(liveJobs.length > 0 ? null : 'No real jobs found from live sources. Try a broader keyword like React, Python, or remote.');
      } catch (liveErr) {
        console.error('Live job sources unavailable:', liveErr);
        setJobs([]);
        setError('Live job sources are unavailable right now. Please check your internet/API configuration and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchApplications = async () => {
    try {
      const data = await apiClient('/applications/');
      setApplications(data);
    } catch (err) {
      console.error('Failed to fetch applications', err);
    }
  };

  return (
    <AppContext.Provider value={{
      jobs, setJobs,
      resumeData, updateResume, clearResume,
      applications, fetchApplications,
      loading, setLoading,
      error, setError,
      fetchJobs
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
