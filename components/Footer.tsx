export default function Footer() {
  return (
    <footer className="py-12 border-t border-gray-100 mt-12">
      <div className="max-w-6xl mx-auto px-6 text-center text-gray-500 text-sm">
        <div className="mb-4 lowercase">© {new Date().getFullYear()} plug</div>
        <div className="flex justify-center gap-6">
          <a className="hover:text-accent" href="#">privacy</a>
          <a className="hover:text-accent" href="#">terms</a>
          <a className="hover:text-accent" href="#">contact</a>
        </div>
      </div>
    </footer>
  );
}
