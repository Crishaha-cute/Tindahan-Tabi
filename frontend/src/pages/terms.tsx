import LegalPage, { type LegalSection } from '../components/legal-page'

const sections: LegalSection[] = [
  {
    heading: 'Acceptance of Terms',
    content: (
      <p>
        By creating an account or using Tindahan Tabi, you agree to these Terms of
        Service. If you do not agree, do not use the service. If you use Tindahan Tabi
        for a business or organization, you confirm that you have authority to act for
        it.
      </p>
    ),
  },
  {
    heading: 'Description of Tindahan Tabi',
    content: (
      <p>
        Tindahan Tabi is a store and credit-management tool for sari-sari store owners.
        It helps organize customer utang, payments, products, balances, due dates,
        inventory information, and related records. Available features may change as the
        service develops.
      </p>
    ),
  },
  {
    heading: 'User Accounts',
    content: (
      <p>
        You must provide accurate account information and keep your sign-in credentials
        and devices secure. You are responsible for activity performed through your
        account and should promptly report suspected unauthorized access to the service
        operator.
      </p>
    ),
  },
  {
    heading: 'Google Sign-In',
    content: (
      <p>
        You may be able to sign in using Google through Laravel Socialite. Your use of a
        Google account remains subject to Google's own terms and policies. Tindahan Tabi
        receives only the basic account information requested for authentication and
        does not request access to Gmail, Drive, contacts, or calendars.
      </p>
    ),
  },
  {
    heading: 'Acceptable Use',
    content: (
      <>
        <p>You must not use Tindahan Tabi to:</p>
        <ul>
          <li>Break applicable laws or violate another person's rights.</li>
          <li>Access another user or store's records without authorization.</li>
          <li>Upload malicious code or interfere with the service.</li>
          <li>Misrepresent transactions, identities, or account ownership.</li>
          <li>Attempt to bypass authentication or security controls.</li>
        </ul>
      </>
    ),
  },
  {
    heading: 'Store and Customer Data',
    content: (
      <p>
        You are responsible for having an appropriate basis to collect, enter, and use
        customer and store information. You must keep that information accurate, limit
        access to authorized people, and handle it consistently with applicable privacy
        and recordkeeping requirements.
      </p>
    ),
  },
  {
    heading: 'Financial Records',
    content: (
      <p>
        Tindahan Tabi assists with organizing records but is not a bank, lender,
        accountant, or financial adviser. You remain responsible for checking every
        transaction, payment, balance, due date, price, and report against your own
        source records before relying on it.
      </p>
    ),
  },
  {
    heading: 'User Responsibilities',
    content: (
      <p>
        You are responsible for the accuracy of information you enter, maintaining any
        records required for your business, securing account access, and using the
        service in a lawful manner. You should correct errors promptly and keep separate
        records or backups where appropriate for your business.
      </p>
    ),
  },
  {
    heading: 'Service Availability',
    content: (
      <p>
        The service may occasionally be unavailable because of maintenance, updates,
        network failures, provider outages, or circumstances outside the operator's
        control. Features may be changed, suspended, or discontinued as the application
        evolves.
      </p>
    ),
  },
  {
    heading: 'Account Suspension or Termination',
    content: (
      <p>
        Access may be limited, suspended, or terminated when reasonably necessary to
        address unlawful use, security risks, material violations of these terms, or
        threats to other users or the service. Users may stop using the service and may
        request account deletion from the service operator.
      </p>
    ),
  },
  {
    heading: 'Disclaimer',
    content: (
      <p>
        Tindahan Tabi is provided as a record-management tool on an “as available” basis.
        To the extent permitted by applicable law, no guarantee is made that the service
        will always be uninterrupted, error-free, or suitable for every business,
        accounting, tax, or legal purpose.
      </p>
    ),
  },
  {
    heading: 'Limitation of Liability',
    content: (
      <p>
        To the extent permitted by applicable law, the service operator is not liable
        for indirect or consequential losses arising from use of, inability to use, or
        reliance on Tindahan Tabi. Nothing in these terms excludes liability that cannot
        legally be excluded or limited.
      </p>
    ),
  },
  {
    heading: 'Changes to the Terms',
    content: (
      <p>
        These terms may be updated as the service or applicable requirements change. The
        last-updated date identifies the current version. Continued use after an update
        indicates acceptance where permitted by applicable law.
      </p>
    ),
  },
  {
    heading: 'Contact Us',
    content: (
      <p>
        For questions about these terms, account access, or service operation, contact
        the Tindahan Tabi service operator through the official support channel provided
        for your deployment.
      </p>
    ),
  },
]

function Terms() {
  return (
    <LegalPage
      title="Terms of Service"
      introduction="These Terms of Service explain the rules and responsibilities that apply when you access or use Tindahan Tabi."
      sections={sections}
      relatedLink={{ label: 'Privacy Policy', to: '/privacy' }}
    />
  )
}

export default Terms
