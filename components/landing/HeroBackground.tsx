export default function HeroBackground() {
  return (
    <div className="hero-bg-layer" aria-hidden="true">
      <div className="hero-mesh" />
      <div className="hero-orbit hero-orbit-outer" data-hero-orbit="outer" />
      <div className="hero-orbit hero-orbit-inner" data-hero-orbit="inner" />
      <span className="hero-accent" data-hero-watermark>
        27
      </span>
    </div>
  );
}
