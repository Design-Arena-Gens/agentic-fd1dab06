import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, User, Job, Application } from '../lib/api';
import Layout from '../components/Layout';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { MapPin, DollarSign, Calendar, Mail } from 'lucide-react';

interface JobDetailsProps {
  user: User;
  onLogout: () => void;
}

export default function JobDetails({ user, onLogout }: JobDetailsProps) {
  const { jobId } = useParams<{ jobId: string }>();
  const [job, setJob] = useState<Job | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [coverLetter, setCoverLetter] = useState('');
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (jobId) {
      loadJobDetails();
    }
  }, [jobId]);

  const loadJobDetails = async () => {
    if (!jobId) return;
    
    try {
      const jobData = await api.getJob(jobId);
      setJob(jobData);

      if (user.user_type === 'employer' && jobData.employer_id === user.id) {
        const appsData = await api.getJobApplications(jobId);
        setApplications(appsData);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load job details');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async () => {
    if (!jobId) return;
    
    setApplying(true);
    setError('');
    setSuccess('');

    try {
      await api.applyToJob(jobId, coverLetter || undefined);
      setSuccess('Application submitted successfully!');
      setCoverLetter('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply');
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <Layout user={user} onLogout={onLogout}>
        <div className="text-center py-12">Loading job details...</div>
      </Layout>
    );
  }

  if (!job) {
    return (
      <Layout user={user} onLogout={onLogout}>
        <Alert variant="destructive">
          <AlertDescription>Job not found</AlertDescription>
        </Alert>
      </Layout>
    );
  }

  const isEmployer = user.user_type === 'employer';
  const isOwnJob = isEmployer && job.employer_id === user.id;

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="max-w-4xl mx-auto space-y-6">
        <Button variant="outline" onClick={() => navigate(-1)}>
          Back
        </Button>

        <Card>
          <CardHeader>
            <CardTitle className="text-3xl">{job.title}</CardTitle>
            <CardDescription className="text-lg">{job.company}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-4 text-gray-600">
              <div className="flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                {job.location}
              </div>
              {job.salary && (
                <div className="flex items-center gap-1">
                  <DollarSign className="w-4 h-4" />
                  {job.salary}
                </div>
              )}
              <div className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                Posted {new Date(job.created_at).toLocaleDateString()}
              </div>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Required Skills</h3>
              <div className="flex flex-wrap gap-2">
                {job.skills.map((skill, idx) => (
                  <span key={idx} className="px-3 py-1 bg-blue-100 text-blue-700 rounded">
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Job Description</h3>
              <p className="text-gray-700 whitespace-pre-wrap">{job.description}</p>
            </div>
          </CardContent>
        </Card>

        {!isEmployer && (
          <Card>
            <CardHeader>
              <CardTitle>Apply for this position</CardTitle>
              <CardDescription>Submit your application with an optional cover letter</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              {success && (
                <Alert>
                  <AlertDescription>{success}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <label htmlFor="coverLetter" className="text-sm font-medium">
                  Cover Letter (Optional)
                </label>
                <Textarea
                  id="coverLetter"
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  rows={6}
                  placeholder="Tell the employer why you're a great fit for this role..."
                />
              </div>

              <Button onClick={handleApply} disabled={applying}>
                {applying ? 'Submitting...' : 'Submit Application'}
              </Button>
            </CardContent>
          </Card>
        )}

        {isOwnJob && (
          <Card>
            <CardHeader>
              <CardTitle>Applications ({applications.length})</CardTitle>
              <CardDescription>View candidates who applied for this position</CardDescription>
            </CardHeader>
            <CardContent>
              {applications.length === 0 ? (
                <p className="text-gray-600 text-center py-8">No applications yet</p>
              ) : (
                <div className="space-y-4">
                  {applications.map((app) => (
                    <Card key={app.id}>
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-lg">{app.applicant_name}</CardTitle>
                            <CardDescription className="flex items-center gap-1 mt-1">
                              <Mail className="w-3 h-3" />
                              {app.applicant_email}
                            </CardDescription>
                          </div>
                          <span className="text-xs text-gray-500">
                            {new Date(app.applied_at).toLocaleDateString()}
                          </span>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {app.applicant_profile?.skills && app.applicant_profile.skills.length > 0 && (
                          <div>
                            <h4 className="text-sm font-semibold mb-2">Skills</h4>
                            <div className="flex flex-wrap gap-2">
                              {app.applicant_profile.skills.map((skill, idx) => (
                                <span key={idx} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        {app.applicant_profile?.experience && (
                          <div>
                            <h4 className="text-sm font-semibold mb-1">Experience</h4>
                            <p className="text-sm text-gray-700">{app.applicant_profile.experience}</p>
                          </div>
                        )}
                        {app.cover_letter && (
                          <div>
                            <h4 className="text-sm font-semibold mb-1">Cover Letter</h4>
                            <p className="text-sm text-gray-700 whitespace-pre-wrap">{app.cover_letter}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
