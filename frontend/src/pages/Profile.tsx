import { useState, useEffect } from 'react';
import { api, User, Profile as ProfileType } from '../lib/api';
import Layout from '../components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface ProfileProps {
  user: User;
  onLogout: () => void;
}

export default function Profile({ user, onLogout }: ProfileProps) {
  const [profile, setProfile] = useState<ProfileType | null>(null);
  const [name, setName] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [experience, setExperience] = useState('');
  const [preferredRole, setPreferredRole] = useState('');
  const [preferredLocation, setPreferredLocation] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const data = await api.getProfile();
      setProfile(data);
      setName(data.name);
      setSkillsInput(data.skills.join(', '));
      setExperience(data.experience);
      setPreferredRole(data.preferred_role);
      setPreferredLocation(data.preferred_location);
    } catch (err) {
      if (err instanceof Error && err.message.includes('not found')) {
        setName(user.name);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load profile');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const skills = skillsInput.split(',').map(s => s.trim()).filter(s => s);
      const data = await api.createOrUpdateProfile({
        name,
        skills,
        experience,
        preferred_role: preferredRole,
        preferred_location: preferredLocation,
      });
      setProfile(data);
      setSuccess('Profile saved successfully!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Layout user={user} onLogout={onLogout}>
        <div className="text-center py-12">Loading profile...</div>
      </Layout>
    );
  }

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">My Profile</CardTitle>
            <CardDescription>
              {profile ? 'Update your profile information' : 'Create your profile to help employers find you'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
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
                <label htmlFor="name" className="text-sm font-medium">Full Name</label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Your full name"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="skills" className="text-sm font-medium">Skills</label>
                <Input
                  id="skills"
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                  required
                  placeholder="e.g. JavaScript, Python, React (comma-separated)"
                />
                <p className="text-xs text-gray-500">Separate skills with commas</p>
              </div>

              <div className="space-y-2">
                <label htmlFor="experience" className="text-sm font-medium">Experience</label>
                <Textarea
                  id="experience"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  required
                  rows={4}
                  placeholder="Describe your work experience..."
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="preferredRole" className="text-sm font-medium">Preferred Role</label>
                <Input
                  id="preferredRole"
                  value={preferredRole}
                  onChange={(e) => setPreferredRole(e.target.value)}
                  required
                  placeholder="e.g. Full Stack Developer"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="preferredLocation" className="text-sm font-medium">Preferred Location</label>
                <Input
                  id="preferredLocation"
                  value={preferredLocation}
                  onChange={(e) => setPreferredLocation(e.target.value)}
                  required
                  placeholder="e.g. Remote, San Francisco, CA"
                />
              </div>

              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : profile ? 'Update Profile' : 'Create Profile'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
