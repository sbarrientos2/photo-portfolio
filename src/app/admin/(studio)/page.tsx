import { getSiteStrict } from '@/lib/data';
import DestinationsManager from '@/components/admin/DestinationsManager';

export default async function AdminPage() {
  const s = await getSiteStrict();
  const photos = s.destinations.flatMap((d) => d.photos);
  return (
    <DestinationsManager
      destinations={s.destinations}
      missingDimensions={photos.filter((p) => !p.width || !p.height).length}
      missingExif={photos.filter((p) => !p.exif).length}
    />
  );
}
