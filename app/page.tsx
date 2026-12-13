export default function Page() {
  return (
    <main className="game-frame">
      <iframe
        className="game-frame__content"
        src="/yggdrasil/index.html"
        title="Yggdrasil Chronicles — The Shattered Realms"
        allow="autoplay; fullscreen; gamepad"
      />
    </main>
  )
}
