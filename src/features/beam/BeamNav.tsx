import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { PINE } from "./light";
import { NAV_LINKS } from "./nav";

// The top menu of every B page: the logo in heavy type, the three links of the
// design and "Pricing". From 1024 px the links stand on the night side of the
// light (see beam.css); on a phone they are behind a menu button.
//
// "Pricing" is the short way to the price and the order form (Peter, 8 Dec
// 2026: "Was ist mit denen, die sofort kaufen wollen?"). On the Lighthouse page
// the price was eight screens down. On the home page and on the Lighthouse
// page the link jumps to the pricing section of that page; from every other
// page it opens the Lighthouse page at its pricing section.
const PRICING_ON_THIS_PAGE: Record<string, string> = { "": "#pricing", "/lighthouse": "#lighthouse-premium" };
const PRICING_PAGE = "/lighthouse#lighthouse-premium";

const BeamNav = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const here = useLocation().pathname.replace(/\/$/, "");

  const pages = NAV_LINKS.map((item) => (
    <Link key={item.to} to={item.to} aria-current={here === item.to ? "page" : undefined}>
      {item.name}
    </Link>
  ));
  const pricingHere = PRICING_ON_THIS_PAGE[here];
  const pricing = pricingHere ? (
    // The same page: a plain jump, and the phone menu closes.
    <a key="pricing" href={pricingHere} onClick={() => setMenuOpen(false)}>
      Pricing
    </a>
  ) : (
    <Link key="pricing" to={PRICING_PAGE}>
      Pricing
    </Link>
  );
  // Lighthouse, Pricing, then the other pages.
  const links = [pages[0], pricing, ...pages.slice(1)];

  return (
    <>
      <nav aria-label="Main" className="hb-nav">
        <Link to="/" aria-label="LetPeopleWork home" className="hb-display hb-logo">
          #LetPeople<span style={{ color: PINE }}>.Work</span>
        </Link>
        <div className="hb-nav-links">{links}</div>
        <button
          type="button"
          className="hb-nav-toggle"
          aria-expanded={menuOpen}
          aria-controls="hb-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={26} aria-hidden="true" /> : <Menu size={26} aria-hidden="true" />}
        </button>
      </nav>
      {menuOpen && (
        <div id="hb-menu" className="hb-nav-panel">
          {links}
        </div>
      )}
    </>
  );
};

export default BeamNav;
