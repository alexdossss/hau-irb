import { Link } from 'react-router-dom'

function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col justify-center px-6 py-16">
      <h1 className="text-[28px] font-bold leading-9 tracking-tight text-gray-900">Page not found</h1>
      <p className="mt-2 text-sm leading-6 text-gray-600">This address does not exist. Check the link, or go back to the HAU-IRB home page.</p>
      <Link to="/" className="mt-5 inline-flex h-11 w-fit items-center rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark">
        Go to the home page
      </Link>
    </main>
  )
}

export default NotFound
