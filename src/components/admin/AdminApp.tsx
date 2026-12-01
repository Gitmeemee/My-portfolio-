'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Check, CircleHelp, Film, LayoutDashboard, LoaderCircle, LockKeyhole, LogOut, Plus, Settings2, Type, UserRound } from 'lucide-react';
import { categories, type AdminStatus, type Category, type PortfolioData, type Profile, type Project } from '@/lib/types';
import { getSiteContent } from '@/lib/site-content';
import { getProjectCategories, orderedProjects } from '@/lib/project-organization';
import { adminRequest, getUploadStorage } from './api';
import { Field } from './Fields';
import ProfileEditor from './ProfileEditor';
import ProjectEditor from './ProjectEditor';
import ProjectPreview from './ProjectPreview';
import SiteContentEditor from './SiteContentEditor';
import type { UserCredential } from 'firebase/auth';

type Tab = 'overview' | 'projects' | 'profile' | 'site';

function Login({ status, onSignedIn }: { status: AdminStatus; onSignedIn: () => Promise<void> }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loginMethod, setLoginMethod] = useState<'password' | 'google'>('password');
  const creatingLocalPassword = status.mode === 'local' && !status.configured;
  function signInError(error: unknown) {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
    const message = error instanceof Error ? error.message : '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return 'Google sign-in was cancelled.';
    if (code === 'auth/popup-blocked') return 'Your browser blocked the Google sign-in window. Allow pop-ups for this website, then try again.';
    if (code === 'auth/unauthorized-domain' || code === 'auth/operation-not-allowed') return 'Google sign-in is not enabled for this website yet. Use your owner email and password.';
    return message.includes('auth/') || message.includes('Firebase:') ? 'Sign-in failed. Check your owner account and try again.' : message || 'Sign-in failed. Please try again.';
  }
  async function createFirebaseSession(method: 'password' | 'google') {
    if (!status.firebase) throw new Error('Owner sign-in is not configured yet.');
    const [{ initializeApp, getApps }, authModule] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
    const app = getApps().find(app => app.name === 'portfolio-admin') || initializeApp(status.firebase, 'portfolio-admin');
    const auth = authModule.getAuth(app);
    await authModule.setPersistence(auth, authModule.inMemoryPersistence);
    try {
      let credential: UserCredential;
      if (method === 'google') {
        const provider = new authModule.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account', ...(email.trim() ? { login_hint: email.trim() } : {}) });
        credential = await authModule.signInWithPopup(auth, provider);
      } else credential = await authModule.signInWithEmailAndPassword(auth, email.trim(), password);
      const idToken = await credential.user.getIdToken(true);
      await adminRequest('/api/admin/session', { method: 'POST', body: JSON.stringify({ idToken }) });
    } finally { await authModule.signOut(auth); }
  }
  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setLoginMethod('password'); setBusy(true);
    try {
      if (creatingLocalPassword && password !== confirmation) throw new Error('The passwords do not match. Enter the same password in both fields.');
      if (status.mode === 'firebase') {
        await createFirebaseSession('password');
      } else {
        await adminRequest('/api/admin/session', { method: 'POST', body: JSON.stringify({ password }) });
      }
      setPassword(''); setConfirmation(''); await onSignedIn();
    } catch (e) {
      setError(signInError(e));
    } finally { setBusy(false); }
  }
  async function googleSignIn() {
    setError(''); setLoginMethod('google'); setBusy(true);
    try { await createFirebaseSession('google'); setPassword(''); await onSignedIn(); }
    catch (error) { setError(signInError(error)); }
    finally { setBusy(false); }
  }
  return <main className="admin-login-page">
    <Link href="/" className="admin-brand">UTIBE PAUL<span>CREATIVE PORTFOLIO</span></Link>
    <section className="admin-login-card">
      <div className="admin-lock"><LockKeyhole size={22} /></div>
      <p className="admin-eyebrow">PRIVATE WORKSPACE</p><h1>Your portfolio,<br />in your hands.</h1>
      <p className="admin-login-intro">{creatingLocalPassword ? 'Create your private dashboard password to start uploading and managing your work on this laptop.' : 'Sign in to upload your work, manage projects and update your professional profile.'}</p>
      {status.configured && status.mode === 'firebase' && <div className="admin-google-signin"><button type="button" className="admin-button admin-button-secondary admin-button-full" onClick={() => void googleSignIn()} disabled={busy}>{busy && loginMethod === 'google' ? <LoaderCircle size={17} className="admin-spin" /> : <span className="admin-google-mark" aria-hidden="true">G</span>}{busy && loginMethod === 'google' ? 'Signing in with Google…' : 'Continue with Google'}</button><p>or sign in with email</p></div>}
      {status.configured || creatingLocalPassword ? <form onSubmit={signIn}>
        <fieldset disabled={busy}>
          {status.mode === 'firebase' && <Field label="Owner email"><input type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} required /></Field>}
          <Field label={creatingLocalPassword ? 'Create a dashboard password' : status.mode === 'local' ? 'Dashboard password' : 'Password'} hint={creatingLocalPassword ? 'Use at least 12 characters. Keep this password private.' : undefined}><input type="password" autoComplete={creatingLocalPassword ? 'new-password' : 'current-password'} minLength={creatingLocalPassword ? 12 : undefined} maxLength={128} value={password} onChange={event => setPassword(event.target.value)} required /></Field>
          {creatingLocalPassword && <Field label="Confirm your password"><input type="password" autoComplete="new-password" minLength={12} maxLength={128} value={confirmation} onChange={event => setConfirmation(event.target.value)} required /></Field>}
          {error && <div className="admin-alert admin-alert-error" role="alert">{error}</div>}
          <button type="submit" className="admin-button admin-button-primary admin-button-full" disabled={busy}>{busy && loginMethod === 'password' && <LoaderCircle size={17} className="admin-spin" />}{busy && loginMethod === 'password' ? creatingLocalPassword ? 'Creating your workspace…' : 'Signing in…' : creatingLocalPassword ? 'Create private workspace' : 'Sign in'}</button>
        </fieldset>
      </form> : <div className="admin-setup-note"><CircleHelp size={21} /><div><strong>Owner account setup required</strong><p>Your dashboard needs its private owner account configured. Follow the setup guide included with this project. Administrator access stays locked until setup is complete.</p></div></div>}
      <p className="admin-login-footer">Access is reserved for the portfolio owner. Your public portfolio link never grants editing access.</p>
      {status.mode === 'local' && <p className="admin-local-note">Local workspace · Changes and uploads are stored on this laptop.</p>}
    </section>
    <Link href="/" className="admin-back-link">View public portfolio</Link>
  </main>;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function AdminApp() {
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [data, setData] = useState<PortfolioData | null>(null);
  const [tab, setTab] = useState<Tab>('overview');
  const [editor, setEditor] = useState<Project | null>(null);
  const [preview, setPreview] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [orderCategory, setOrderCategory] = useState<'all' | Category>('all');

  async function refresh() {
    const nextStatus = await adminRequest<AdminStatus>('/api/admin/status');
    setStatus(nextStatus);
    if (nextStatus.authenticated) setData(await adminRequest<PortfolioData>('/api/admin/data'));
    else setData(null);
  }
  useEffect(() => {
    let current = true;
    async function load() {
      try { await refresh(); }
      catch (e) { if (current) setError(e instanceof Error ? e.message : 'Your dashboard could not be loaded.'); }
      finally { if (current) setLoading(false); }
    }
    void load();
    return () => { current = false; };
  }, []);
  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(''), 6000); return () => window.clearTimeout(timer); }, [notice]);

  function selectTab(value: Tab) { setTab(value); setEditor(null); setError(''); setNotice(''); }
  function newProject() {
    setTab('projects'); setError(''); setNotice('');
    const now = new Date().toISOString();
    setEditor({ id: crypto.randomUUID(), title: '', slug: '', description: '', category: 'AI Video Production', categories: ['AI Video Production'], tools: [], date: '', client: '', credits: '', video: null, image: null, thumbnail: null, published: false, featured: false, order: data?.projects.length || 0, createdAt: now, updatedAt: now });
  }
  async function saveProject(project: Project) {
    const existing = data?.projects.some(item => item.id === project.id);
    const slug = project.slug || project.title.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || project.id;
    await adminRequest(existing ? `/api/admin/projects/${encodeURIComponent(project.id)}` : '/api/admin/projects', { method: existing ? 'PATCH' : 'POST', body: JSON.stringify({ ...project, slug }) });
    await refresh(); setEditor(null); setNotice(project.published ? 'Project published. It is now visible on your portfolio.' : 'Draft saved. This project is private.');
  }
  async function saveProfile(profile: Profile, message = 'Your profile has been updated.') {
    await adminRequest('/api/admin/profile', { method: 'PUT', body: JSON.stringify(profile) });
    await refresh(); setNotice(message);
  }
  async function changePublished(project: Project) {
    setBusy(true); setError(''); setNotice('');
    try {
      if (!project.published && !project.video && !project.image) { setEditor(project); throw new Error('Add a video or image in the editor before publishing this project.'); }
      await adminRequest(`/api/admin/projects/${encodeURIComponent(project.id)}`, { method: 'PATCH', body: JSON.stringify({ ...project, published: !project.published }) });
      await refresh(); setNotice(project.published ? 'Project unpublished. It is now private.' : 'Project published.');
    } catch (e) { setError(e instanceof Error ? e.message : 'The project could not be updated.'); }
    finally { setBusy(false); }
  }
  async function deleteProject(project: Project) {
    if (!window.confirm(`Delete “${project.title}”? This removes the project from your portfolio and dashboard. This cannot be undone.`)) return;
    setBusy(true); setError(''); setNotice('');
    try { await adminRequest(`/api/admin/projects/${encodeURIComponent(project.id)}`, { method: 'DELETE' }); await refresh(); setNotice('Project deleted.'); }
    catch (e) { setError(e instanceof Error ? e.message : 'The project could not be deleted.'); }
    finally { setBusy(false); }
  }
  async function moveProject(id: string, direction: 'first' | -1 | 1) {
    if (!data || busy) return;
    const scope = orderCategory === 'all' ? undefined : orderCategory;
    const projects = orderedProjects(data.projects, scope);
    const index = projects.findIndex(project => project.id === id);
    if (index < 0) return;
    if (direction === 'first') {
      if (index === 0) return;
      projects.unshift(...projects.splice(index, 1));
    } else {
      const visible = projects.filter(project => filter === 'all' || (filter === 'published' ? project.published : !project.published));
      const visibleIndex = visible.findIndex(project => project.id === id);
      const neighbour = visible[visibleIndex + direction];
      if (visibleIndex < 0 || !neighbour) return;
      const target = projects.findIndex(project => project.id === neighbour.id);
      [projects[index], projects[target]] = [projects[target], projects[index]];
    }
    setBusy(true); setError(''); setNotice('');
    try { await adminRequest('/api/admin/reorder', { method: 'POST', body: JSON.stringify({ ids: projects.map(project => project.id), ...(scope ? { category: scope } : {}) }) }); await refresh(); setNotice(scope ? `Order saved for ${scope}. Other categories keep their order.` : 'Overall project order saved. Saved category arrangements stay separate.'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Project order could not be updated.'); }
    finally { setBusy(false); }
  }
  async function logout() {
    setBusy(true); setError('');
    try { await adminRequest('/api/admin/logout', { method: 'POST' }); setData(null); setEditor(null); await refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : 'You could not be signed out. Please try again.'); }
    finally { setBusy(false); }
  }

  if (loading) return <main className="admin-loading"><LoaderCircle className="admin-spin" size={26} /><p>Opening your workspace…</p></main>;
  if (!status || (status.authenticated && !data)) return <main className="admin-login-page"><section className="admin-login-card"><h1>Workspace unavailable</h1><p role="alert">{error || 'Your dashboard could not be loaded.'}</p><button type="button" className="admin-button admin-button-primary" onClick={() => window.location.reload()}>Try again</button></section></main>;
  if (!status.authenticated || !data) return <Login status={status} onSignedIn={refresh} />;

  const projects = orderedProjects(data.projects);
  const arranged = orderedProjects(data.projects, orderCategory === 'all' ? undefined : orderCategory);
  const storage = getUploadStorage(status);
  const filtered = arranged.filter(project => filter === 'all' || (filter === 'published' ? project.published : !project.published));
  const statistics = [
    ['Total projects', projects.length], ['Published', projects.filter(project => project.published).length],
    ['Drafts', projects.filter(project => !project.published).length], ['Featured', projects.filter(project => project.featured && project.published).length],
  ];
  return <div className="admin-workspace">
    <aside className="admin-sidebar">
      <Link href="/" className="admin-brand">UTIBE PAUL<span>CREATIVE PORTFOLIO</span></Link>
      <p className="admin-sidebar-caption">OWNER WORKSPACE</p>
      <nav aria-label="Dashboard navigation">
        <button className={tab === 'overview' ? 'is-active' : ''} onClick={() => selectTab('overview')} aria-current={tab === 'overview' ? 'page' : undefined}><LayoutDashboard size={19} />Overview</button>
        <button className={tab === 'projects' ? 'is-active' : ''} onClick={() => selectTab('projects')} aria-current={tab === 'projects' ? 'page' : undefined}><Film size={19} />Projects<span className="admin-nav-count">{projects.length}</span></button>
        <button className={tab === 'profile' ? 'is-active' : ''} onClick={() => selectTab('profile')} aria-current={tab === 'profile' ? 'page' : undefined}><UserRound size={19} />Profile & CV</button>
        <button className={tab === 'site' ? 'is-active' : ''} onClick={() => selectTab('site')} aria-current={tab === 'site' ? 'page' : undefined}><Type size={19} />Site text</button>
      </nav>
      <div className="admin-sidebar-bottom"><div className="admin-privacy-note"><LockKeyhole size={17} /><p><strong>Private access</strong>Only you can manage this portfolio.</p></div><button type="button" onClick={() => void logout()} className="admin-logout" disabled={busy}><LogOut size={18} />Sign out</button></div>
    </aside>
    <div className="admin-main">
      <header className="admin-topbar"><span>Portfolio management</span><Link href="/" target="_blank">View public portfolio</Link></header>
      <main className="admin-content" id="admin-content">
        <div className="admin-page-heading"><div><p className="admin-eyebrow">{data.profile.name.toUpperCase()}</p><h1>{tab === 'overview' ? 'Workspace overview' : tab === 'projects' ? 'Your projects' : tab === 'site' ? 'Site text' : 'Profile & CV'}</h1><p>{tab === 'overview' ? 'A clear view of your work, ready for the next opportunity.' : tab === 'projects' ? 'Upload, organise and publish your creative work.' : tab === 'site' ? 'Correct and refine the words across your website.' : 'The information recruiters and clients see.'}</p></div>{(tab === 'overview' || tab === 'projects') && !editor && <button type="button" className="admin-button admin-button-primary" onClick={newProject}><Plus size={18} />Add project</button>}</div>
        {status.mode === 'local' && <div className="admin-environment"><Settings2 size={16} /><span>Local workspace · Your changes are saved on this laptop. Online publishing requires the hosting setup.</span></div>}
        {storage === 'unconfigured' && <div className="admin-environment" role="status"><Settings2 size={16} /><span>File uploads need their storage connection completed. You can still edit your profile, correct page text and add YouTube or Vimeo projects.</span></div>}
        {error && <div className="admin-alert admin-alert-error" role="alert">{error}</div>}
        {notice && <div className="admin-alert admin-alert-success" role="status"><Check size={17} />{notice}</div>}

        {tab === 'overview' && <>
          <div className="admin-statistics">{statistics.map(([label, count]) => <div className="admin-stat" key={String(label)}><span>{label}</span><strong>{count}</strong></div>)}</div>
          <div className="admin-overview-grid"><section className="admin-panel"><div className="admin-panel-heading"><div><h2>Ready when you are</h2><p className="admin-section-description">Turn your finished work into a portfolio project.</p></div></div><div className="admin-steps"><div><span>Upload your work</span><p>Add a video, an image or a YouTube or Vimeo link.</p></div><div><span>Add the project details</span><p>Include a title, category and your contribution.</p></div><div><span>Publish your work</span><p>Your public portfolio updates at the same link.</p></div></div><button type="button" className="admin-button admin-button-secondary" onClick={newProject}><Plus size={17} />Add your work</button></section>
          <section className="admin-panel"><div className="admin-panel-heading"><h2>Recent activity</h2></div>{data.activity.length ? <ul className="admin-activity">{[...data.activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6).map(activity => <li key={activity.id}><p>{activity.message}</p><time dateTime={activity.at}>{formatDate(activity.at)}</time></li>)}</ul> : <div className="admin-empty"><p>No activity yet.</p><span>Your project and profile updates will appear here.</span></div>}</section></div>
          <section className="admin-panel admin-access-summary"><LockKeyhole size={22} /><div><h2>Your work. Your control.</h2><p>Visitors can view published images and play your videos. Your drafts and editing tools stay inside this private dashboard.</p></div></section>
        </>}

        {tab === 'projects' && (editor ? <ProjectEditor key={editor.id} project={editor} isNew={!data.projects.some(project => project.id === editor.id)} storage={storage} uploadLimits={status.uploadLimits} onSave={saveProject} onCancel={() => setEditor(null)} /> : <section className="admin-panel admin-project-panel">
          <div className="admin-project-toolbar"><div className="admin-project-filter-controls"><label className="admin-order-select"><span>Arrange in</span><select value={orderCategory} onChange={event => { setOrderCategory(event.target.value as 'all' | Category); setNotice(''); }} disabled={busy}><option value="all">All projects / homepage</option>{categories.map(category => <option key={category} value={category}>{category}</option>)}</select></label><div className="admin-filter-tabs" role="group" aria-label="Filter projects">{(['all', 'published', 'draft'] as const).map(value => <button type="button" key={value} className={filter === value ? 'is-active' : ''} aria-pressed={filter === value} onClick={() => setFilter(value)} disabled={busy}>{value === 'all' ? 'All projects' : value === 'draft' ? 'Drafts' : 'Published'}</button>)}</div></div><p className="admin-hint">{orderCategory === 'all' ? 'Set the All Projects list and homepage order. Selected work uses only featured projects when you have any. Each category can have its own arrangement.' : `Set the order within ${orderCategory}. Other categories are unchanged.`} Changes save immediately. Move up and down follow the visible list; Move to first puts the project first in this arrangement. Positions include drafts, which stay private.</p></div>
          {filtered.length ? <div className="admin-project-list" aria-busy={busy}>{filtered.map((project, visibleIndex) => { const index = arranged.findIndex(item => item.id === project.id); const cover = project.thumbnail || project.image; return <article className="admin-project-row" key={project.id}>
            <button type="button" className="admin-project-image admin-project-preview-trigger" onClick={() => setPreview(project)} disabled={!project.video && !project.image} aria-label={`Preview ${project.title}`}>{cover ? <img src={cover.url} alt="" /> : <Film size={28} />}</button>
            <div className="admin-project-information"><div className="admin-project-badges"><span className="admin-badge admin-badge-position">Position {index + 1}</span><span className={`admin-badge ${project.published ? 'admin-badge-published' : ''}`}>{project.published ? 'Published' : 'Draft'}</span>{project.featured && <span className="admin-badge">Featured</span>}{data.profile.showreelProjectId === project.id && <span className="admin-badge">Showreel</span>}</div><h2>{project.title}</h2><p>{getProjectCategories(project).join(' · ')}{project.date ? ` · ${formatDate(project.date)}` : ''}</p>{!project.video && !project.image && <span className="admin-hint">A video or image has not been added yet.</span>}</div>
            <div className="admin-project-controls"><div><button type="button" className="admin-button admin-button-secondary" onClick={() => { setEditor(project); setError(''); }} disabled={busy}>Edit project</button><button type="button" className="admin-text-button" onClick={() => setPreview(project)} disabled={!project.video && !project.image}>Preview work</button><button type="button" className="admin-text-button" onClick={() => void changePublished(project)} disabled={busy}>{project.published ? 'Unpublish' : 'Publish'}</button></div><div className="admin-project-secondary-controls"><button type="button" onClick={() => void moveProject(project.id, 'first')} disabled={busy || index === 0} aria-label={`Move ${project.title} to first in ${orderCategory === 'all' ? 'all projects' : orderCategory}`}>Move to first</button><button type="button" onClick={() => void moveProject(project.id, -1)} disabled={busy || visibleIndex === 0} aria-label={`Move ${project.title} up`}>Move up</button><button type="button" onClick={() => void moveProject(project.id, 1)} disabled={busy || visibleIndex === filtered.length - 1} aria-label={`Move ${project.title} down`}>Move down</button><button type="button" className="admin-danger-text" onClick={() => void deleteProject(project)} disabled={busy}>Delete</button></div></div>
          </article>; })}</div> : <div className="admin-empty admin-empty-large"><Film size={30} /><h2>{!projects.length ? 'Your next project starts here.' : 'No projects in this view.'}</h2><p>{!projects.length ? 'Upload a video or image and add the story behind your work.' : 'Choose another category or publication filter, or add a new project.'}</p><button className="admin-button admin-button-primary" type="button" onClick={newProject}><Plus size={17} />Add project</button></div>}
        </section>)}

        {tab === 'profile' && <ProfileEditor profile={data.profile} projects={projects} storage={storage} uploadLimits={status.uploadLimits} onSave={saveProfile} />}
        {tab === 'site' && <SiteContentEditor value={getSiteContent(data.profile)} onSave={next => saveProfile({ ...data.profile, siteContent: next }, 'Your website text has been updated.')} />}
      </main>
      <footer className="admin-dashboard-footer"><span>Utibe Paul · Private workspace</span><Link href="/contact" target="_blank">View contact page</Link></footer>
    </div>
    {preview && <ProjectPreview key={preview.id} project={preview} onClose={() => setPreview(null)}/>}
  </div>;
}
