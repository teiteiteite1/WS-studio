import OfficialGallery from "../OfficialGallery";
import { officialMetadata } from "../official-language";
export const metadata = officialMetadata("ja", true);
export default function GalleryPage() { return <OfficialGallery locale="ja" />; }
