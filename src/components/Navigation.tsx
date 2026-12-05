import { useState, useEffect } from "react";
import { Menu, X, ChevronDown } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import logo from "@/assets/LPW_Banner_White.png";

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isLighthouseMenuOpen, setIsLighthouseMenuOpen] = useState(false);
  const [lighthouseMenuTimeout, setLighthouseMenuTimeout] = useState<NodeJS.Timeout | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  // Tools first, company second. Home is the logo.
  const navItems = [
    { name: "AI", href: "/ai", isHash: false },
    // The German workshop «KI sinnvoll nutzen» (Peter, 5 Dec 2026), on sale
    // until 3 Feb 2027. German label, because the page is German.
    { name: "KI-Workshop", href: "/ki-sinnvoll-nutzen/", isHash: false },
    // Sizing Poker left the top menu in October 2026 (weekly, 16 Oct): about
    // three visits a week. It stays live and is linked from the footer, the
    // homepage teaser, the Jira guide and Lighthouse's Refinement tab.
  ];

  // Trimmed from ten anchors to the ones a visitor actually looks for; the
  // rest are one scroll away on the page itself.
  const lighthouseSubItems = [
    { name: "Downloads", href: "#downloads" },
    { name: "Free 30-day trial", href: "#lighthouse-trial" },
    { name: "See it in 10 minutes", href: "#first-forecast" },
    { name: "Where it runs", href: "#where-it-runs" },
    { name: "Pricing", href: "#lighthouse-premium" },
    { name: "Get a License", href: "#lighthouse-license" },
    { name: "FAQ", href: "#faq" },
    { name: "AI Integration", href: "#lighthouse-ai" },
  ];

  const handleNavClick = (item: typeof navItems[0]) => {
    if (item.isHash && location.pathname !== "/") {
      // If we're not on home page and clicking a hash link, go to home first
      navigate("/" + item.href);
    }
    setIsOpen(false);
  };

  const handleLighthouseClick = () => {
    if (location.pathname === "/lighthouse") {
      // If already on lighthouse page, scroll to top
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      // Navigate to lighthouse page and scroll to top
      navigate("/lighthouse");
      // Small delay to ensure navigation completes before scrolling
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 100);
    }
    setIsOpen(false);
    setIsLighthouseMenuOpen(false);
  };

  const handleLighthouseSubClick = (href: string) => {
    if (location.pathname === "/lighthouse") {
      // If we're already on lighthouse page, update URL and scroll to section
      navigate("/lighthouse" + href, { replace: false });
      // Small delay to ensure navigation completes before scrolling
      setTimeout(() => {
        const element = document.querySelector(href);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } else {
      // Navigate to lighthouse page with anchor
      navigate("/lighthouse" + href);
    }
    setIsOpen(false);
    setIsLighthouseMenuOpen(false);
  };

  const handleMouseEnterLighthouse = () => {
    if (lighthouseMenuTimeout) {
      clearTimeout(lighthouseMenuTimeout);
      setLighthouseMenuTimeout(null);
    }
    setIsLighthouseMenuOpen(true);
  };

  const handleMouseLeaveLighthouse = () => {
    const timeout = setTimeout(() => {
      setIsLighthouseMenuOpen(false);
    }, 200); // 200ms delay before closing
    setLighthouseMenuTimeout(timeout);
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (lighthouseMenuTimeout) {
        clearTimeout(lighthouseMenuTimeout);
      }
    };
  }, [lighthouseMenuTimeout]);

  return (
    // --nav-top is the height of the year-end budget bar while it is on
    // screen (components/BudgetBar.tsx), and unset the rest of the time.
    <nav
      className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-xs border-b border-border safe-top"
      style={{ top: "var(--nav-top, 0px)" }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="shrink-0">
            <a href="/" className="flex items-center">
              <img 
                src={logo} 
                alt="LetPeopleWork Logo" 
                className="h-8" 
                width="180" 
                height="32"
                loading="eager"
                fetchPriority="high"
              />
            </a>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {/* Lighthouse Dropdown */}
            <div 
              className="relative group"
              onMouseEnter={handleMouseEnterLighthouse}
              onMouseLeave={handleMouseLeaveLighthouse}
            >
              <button
                onClick={handleLighthouseClick}
                className="flex items-center text-foreground hover:text-primary transition-colors duration-200 font-medium"
              >
                Lighthouse
                <ChevronDown className="ml-1 h-4 w-4" />
              </button>
              
              {isLighthouseMenuOpen && (
                <div className="absolute top-full left-0 mt-1 w-48 bg-background border border-border rounded-md shadow-lg z-50">
                  {lighthouseSubItems.map((subItem) => (
                    <button
                      key={subItem.name}
                      onClick={() => handleLighthouseSubClick(subItem.href)}
                      className="block w-full text-left px-4 py-2 text-sm text-foreground hover:text-primary hover:bg-accent transition-colors"
                    >
                      {subItem.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {navItems.map((item) => (
              <a
                key={item.name}
                href={item.href}
                onClick={() => handleNavClick(item)}
                className="text-foreground hover:text-primary transition-colors duration-200 font-medium"
              >
                {item.name}
              </a>
            ))}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-md text-foreground hover:text-primary transition-colors"
            >
              {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isOpen && (
          <div className="md:hidden border-t border-border">
            <div className="px-2 pt-2 pb-3 space-y-1">
              {/* Mobile: Lighthouse is one link. The anchors are one scroll
                  away on the page itself; seven sub-rows buried the rest of
                  the menu. */}
              <button
                onClick={handleLighthouseClick}
                className="block w-full text-left px-3 py-2 rounded-md text-foreground hover:text-primary hover:bg-accent transition-colors font-medium"
              >
                Lighthouse
              </button>

              {navItems.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  className="block px-3 py-2 rounded-md text-foreground hover:text-primary hover:bg-accent transition-colors font-medium"
                  onClick={() => handleNavClick(item)}
                >
                  {item.name}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navigation;