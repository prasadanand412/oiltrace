import { Link } from "react-router-dom";

export function OilTraceMark() {
  return (
    <img
      className="oiltrace-mark"
      src={`${import.meta.env.BASE_URL}oiltrace-mark.svg`}
      width="64"
      height="64"
      alt=""
    />
  );
}

export function Logo({ dark = false }) {
  return (
    <Link to="/" className={`logo ${dark ? "logo-dark" : ""}`}>
      <span className="logo-mark">
        <OilTraceMark />
      </span>
      <span>
        <strong>OilTrace</strong>
        <small>SPILL INTELLIGENCE</small>
      </span>
    </Link>
  );
}
