import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiProblem, saveCustomer } from '../api/ledger'
import { useNotice } from '../components/ledger-context'
import { ErrorState, Skeleton } from '../components/ledger-ui'
import { useLedgerQuery } from '../hooks/use-ledger-query'
import type { Customer, CustomerInput, Result } from '../types/ledger'

function CustomerForm({ customer, id }: { customer?: Customer; id?: string }) {
  const navigate = useNavigate()
  const notify = useNotice()
  const saving = useRef(false)
  const [busy, setBusy] = useState(false)
  const [values, setValues] = useState<CustomerInput>({
    name: customer?.name ?? '',
    phone: customer?.phone ?? '',
    address: customer?.address ?? '',
    notes: customer?.notes ?? '',
    credit_limit: customer?.credit_limit ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  function change(field: keyof CustomerInput, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving.current) return
    saving.current = true
    setBusy(true)
    setError('')
    setErrors({})
    try {
      const result = await saveCustomer(
        { ...values, name: values.name.trim() },
        id,
      )
      notify({
        type: 'success',
        title: id ? 'Customer Updated' : 'Customer Added',
        message: `${result.data.name} has been ${id ? 'updated' : 'added'} successfully.`,
      })
      navigate(`/customers/${result.data.id}`, { replace: true })
    } catch (caught) {
      const problem = apiProblem(caught)
      if (problem.unauthenticated) navigate('/login', { replace: true })
      setErrors(problem.fields)
      setError(problem.message)
    } finally {
      saving.current = false
      setBusy(false)
    }
  }
  return (
    <form
      className="ledger-card ledger-form"
      onSubmit={submit}
      aria-busy={busy}
    >
      {(['name', 'phone', 'address', 'notes', 'credit_limit'] as const).map((field) => {
        const labels = {
          name: 'Customer Name',
          phone: 'Phone Number',
          address: 'Address',
          notes: 'Notes',
          credit_limit: 'Credit Limit',
        }
        const props = {
          id: field,
          name: field,
          value: values[field],
          onChange: (
            event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
          ) => change(field, event.target.value),
          required: field === 'name',
          maxLength:
            field === 'name'
              ? 255
              : field === 'phone'
                ? 40
                : field === 'address'
                  ? 500
                  : field === 'notes'
                    ? 5000
                    : 13,
          'aria-invalid': !!errors[field],
          'aria-describedby': errors[field] ? `${field}-error` : undefined,
          disabled: busy,
        }
        return (
          <div className="ledger-field" key={field}>
            <label htmlFor={field}>
              {labels[field]} {field !== 'name' && <span>(optional)</span>}
            </label>
            {field === 'notes' || field === 'address' ? (
              <textarea {...props} rows={field === 'notes' ? 4 : 2} />
            ) : (
              <input
                {...props}
                type={field === 'phone' ? 'tel' : 'text'}
                inputMode={field === 'credit_limit' ? 'decimal' : undefined}
                pattern={field === 'credit_limit' ? '[0-9]{1,10}(\\.[0-9]{1,2})?' : undefined}
                placeholder={field === 'credit_limit' ? 'No limit' : undefined}
                autoComplete={field === 'phone' ? 'tel' : field === 'name' ? 'name' : undefined}
              />
            )}
            {errors[field] && (
              <p className="ledger-field-error" id={`${field}-error`}>
                {errors[field]}
              </p>
            )}
          </div>
        )
      })}
      {error && (
        <p className="ledger-error" role="alert">
          {error}
        </p>
      )}
      <div className="ledger-actions">
        <button className="ledger-button" disabled={busy}>
          {busy ? 'Saving…' : 'Save Customer'}
        </button>
        <Link
          className="ledger-button ledger-button--secondary"
          to={id ? `/customers/${id}` : '/customers'}
        >
          Cancel
        </Link>
      </div>
    </form>
  )
}

export default function CustomerFormPage() {
  const { id } = useParams()
  const query = useLedgerQuery<Result<Customer>>(
    id ? `/api/customers/${id}` : null,
  )
  return (
    <>
      <header className="ledger-page-heading">
        <div>
          <Link
            to={id ? `/customers/${id}` : '/customers'}
            className="ledger-back"
          >
            ← Back to customers
          </Link>
          <h1>{id ? 'Edit customer' : 'Add customer'}</h1>
          <p>
            {id
              ? 'Update their details while preserving the ledger.'
              : 'A new customer starts with no outstanding balance.'}
          </p>
        </div>
      </header>
      {query.loading ? (
        <Skeleton />
      ) : query.error ? (
        <ErrorState message={query.error} retry={query.refresh} />
      ) : (
        (!id || query.data) && (
          <CustomerForm key={id ?? 'new'} id={id} customer={query.data?.data} />
        )
      )}
    </>
  )
}
