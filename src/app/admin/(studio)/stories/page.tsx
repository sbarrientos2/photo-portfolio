import { getSiteStrict } from '@/lib/data';
import StoriesList from '@/components/admin/StoriesList';

export default async function AdminStoriesPage() {
  const s = await getSiteStrict();
  return <StoriesList stories={s.stories} destinations={s.destinations} />;
}
