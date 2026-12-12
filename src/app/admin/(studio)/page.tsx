import { getSiteStrict } from '@/lib/data';
import DestinationsManager from '@/components/admin/DestinationsManager';

export default async function AdminPage() {
  const s = await getSiteStrict();
  const missing = s.destinations.flatMap((d) => d.photos).filter((p) => !p.width || !p.height).length;
  return <DestinationsManager destinations={s.destinations} missingDimensions={missing} />;
}
