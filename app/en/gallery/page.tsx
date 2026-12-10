import OfficialGallery from "../../OfficialGallery";
import { officialMetadata } from "../../official-language";
export const metadata = officialMetadata("en", true);
export default function GalleryPage() { return <OfficialGallery locale="en" />; }
