import {publicImageUrl} from '../lib/image-paths';

/** Image du site placée dans un texte. Un clic l'ouvre en grand, sauf si elle est déjà dans un lien. */
export default function TextImage({path,alt,width,linked}:{path:string;alt:string;width?:number;linked:boolean}) {
  const url = publicImageUrl(path, import.meta.env.BASE_URL);
  const image = <img src={url} alt={alt} width={width} className="structured-image" decoding="async" loading="lazy"
    data-image-path={path} data-image-width={width}/>;
  return linked ? image : <a className="structured-image-link" href={url} target="_blank" rel="noopener noreferrer"
    title={alt || undefined} aria-label={`${alt || 'Image'} : ouvrir en grand`}>{image}</a>;
}
