import { useState } from "react";
import { FiEye, FiThumbsUp, FiExternalLink, FiAward, FiPlay } from "react-icons/fi";
import SaveButton from "./SaveButton";
import {
  formatCount,
  formatDuration,
  formatRelativeDate,
  hostname,
  pluralize,
  safeHref,
} from "../../utils/format";

/** Image that disappears gracefully if the remote file fails to load. */
function Thumb({ src, className, children }) {
  const [failed, setFailed] = useState(false);
  const href = safeHref(src);
  if (!href || failed) return children ? <div className={`${className} thumb--empty`}>{children}</div> : null;
  return (
    <div className={className}>
      <img src={href} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
      {children}
    </div>
  );
}

/** The whole card is clickable through the title link (stretched link pattern). */
const TitleLink = ({ url, children, className = "card__title" }) => (
  <h3 className={className}>
    <a href={safeHref(url)} target="_blank" rel="noopener noreferrer" className="card__link">
      {children}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  </h3>
);

export function VideoCard({ item, saved, onToggleSave }) {
  const duration = formatDuration(item.duration);
  const published = formatRelativeDate(item.publishedAt);
  return (
    <article className="card card--video">
      <Thumb src={item.thumbnail} className="card__media card__media--video">
        {duration && <span className="duration">{duration}</span>}
        <span className="card__play" aria-hidden="true">
          <FiPlay />
        </span>
      </Thumb>
      <div className="card__body">
        <TitleLink url={item.url}>{item.title}</TitleLink>
        {item.channel && <p className="card__meta card__meta--strong">{item.channel}</p>}
        <p className="card__meta">
          {item.views > 0 && (
            <span className="meta-item" title={`${item.views.toLocaleString()} views`}>
              <FiEye aria-hidden="true" /> {pluralize(item.views, "view")}
            </span>
          )}
          {item.likes > 0 && (
            <span className="meta-item" title={`${item.likes.toLocaleString()} likes`}>
              <FiThumbsUp aria-hidden="true" /> {formatCount(item.likes)}
            </span>
          )}
          {published && <span className="meta-item">{published}</span>}
        </p>
      </div>
      <SaveButton saved={saved} onToggle={onToggleSave} title={item.title} className="card__save card__save--overlay" />
    </article>
  );
}

const Monogram = ({ host }) => (
  <span className="monogram" aria-hidden="true">
    {(host || "?").charAt(0).toUpperCase()}
  </span>
);

export function ArticleCard({ item, saved, onToggleSave }) {
  const host = item.source || hostname(item.url);
  return (
    <article className="card card--row card--article">
      <div className="card__body">
        <p className="card__source">
          <Monogram host={host} />
          <span>{host}</span>
        </p>
        <TitleLink url={item.url}>{item.title}</TitleLink>
        {item.snippet && <p className="card__text">{item.snippet}</p>}
      </div>
      <SaveButton saved={saved} onToggle={onToggleSave} title={item.title} className="card__save" />
    </article>
  );
}

export function PaperCard({ item, saved, onToggleSave }) {
  const details = [item.authors, item.venue, item.date].filter(Boolean);
  return (
    <article className="card card--row card--paper">
      <div className="card__body">
        <div className="card__badges">
          {item.citations > 0 && (
            <span className="badge badge--paper">
              <FiAward aria-hidden="true" /> {pluralize(item.citations, "citation")}
            </span>
          )}
          {item.date && <span className="badge">{item.date}</span>}
        </div>
        <TitleLink url={item.url}>{item.title}</TitleLink>
        {details.length > 0 && <p className="card__meta">{details.join(" · ")}</p>}
        {item.summary && <p className="card__text card__text--clamp3">{item.summary}</p>}
        {item.provider && <p className="card__provider">via {item.provider}</p>}
      </div>
      <SaveButton saved={saved} onToggle={onToggleSave} title={item.title} className="card__save" />
    </article>
  );
}

export function BlogCard({ item, saved, onToggleSave }) {
  const host = item.source || hostname(item.url);
  return (
    <article className="card card--blog">
      <Thumb src={item.imageUrl} className="card__media card__media--blog" />
      <div className="card__body">
        <p className="card__source">
          <Monogram host={host} />
          <span>{host}</span>
          <FiExternalLink aria-hidden="true" className="card__source-icon" />
        </p>
        <TitleLink url={item.url}>{item.title}</TitleLink>
        {item.snippet && <p className="card__text">{item.snippet}</p>}
      </div>
      <SaveButton saved={saved} onToggle={onToggleSave} title={item.title} className="card__save" />
    </article>
  );
}

export const CARD_FOR = {
  videos: VideoCard,
  articles: ArticleCard,
  papers: PaperCard,
  blogs: BlogCard,
};
