import { useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import { AdminWorkspace } from './Admin';
import { createAdminDemoAdapter } from '../services/adminDemoAdapter';
import { ExperienceDialog, GuidedTour } from '../components/layout/ProductExperience';

const steps = [
  ['overview', 'Dashboard overview', 'See counts for the fictional catalogue and sample accounts.'],
  ['destinations', 'Manage destinations', 'Search, edit and publish sample destinations. Attractions, hotels, transportation and videos are part of the destination editor.'],
  ['blogs', 'Manage the Travel Journal', 'Edit sample articles, link destinations and manage publication status.'],
  ['users', 'Manage account access', 'Try changing a sample account’s role or suspending it.'],
  ['settings', 'Manage the product experience', 'Try the settings that control onboarding and the assistant in the live workspace.'],
];

export default function AdminDemo() {
  const [service, setService] = useState(createAdminDemoAdapter);
  const [index, setIndex] = useState(null);
  const [complete, setComplete] = useState(false);
  const { settings } = useOutletContext();
  if (settings.demo === false) return <section className="page"><h1>Admin Demo is unavailable</h1><Link to="/">Return to TravAI</Link></section>;
  return <>
    <AdminWorkspace demo service={service} user={{ id: 'demo-visitor' }} tourSection={steps[index]?.[0]}
      onReset={() => setService(createAdminDemoAdapter())} onTour={() => { setComplete(false); setIndex(0); }} />
    {index !== null && <GuidedTour steps={steps.map(([id, title, description]) => ['/admin/demo', `[data-tour="admin-current-${id}"]`, title, description])} index={index} setIndex={setIndex} onClose={() => setIndex(null)}
      onFinish={() => { setIndex(null); setComplete(true); }} />}
    {complete && <ExperienceDialog label="Admin tour complete" onClose={() => setComplete(false)}>
      <h2>You’ve explored the TravAI admin workspace</h2>
      <p>Keep experimenting with sample records or return to the website.</p>
      <div className="experience-actions"><button className="button" onClick={() => setComplete(false)}>Keep exploring</button><Link className="text-button" to="/">Return to TravAI</Link></div>
    </ExperienceDialog>}
  </>;
}
