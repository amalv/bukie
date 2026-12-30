import Header from "./Header";
export default function NotFound() {
  return (
    <>
      <Header />
      <main>
        <h1 style={{ fontSize: "1.25rem", margin: "2rem 0" }}>Not found</h1>
        <p>The requested resource could not be found.</p>
      </main>
    </>
  );
}
