import LegalPage, { type LegalSection } from '../components/legal-page'

const sections: LegalSection[] = [
  {
    heading: 'Information We Collect',
    content: (
      <>
        <p>
          We process information that you provide when you create or use an account,
          including your name, email address, profile information, and information you
          enter while using Tindahan Tabi.
        </p>
        <p>
          The service may also process basic request and device information needed to
          operate, secure, and troubleshoot the application, such as an IP address,
          browser type, and request logs.
        </p>
      </>
    ),
  },
  {
    heading: 'Google Sign-In',
    content: (
      <>
        <p>
          Tindahan Tabi uses Google Sign-In through Laravel Socialite. When you choose
          Google Sign-In, Google may provide the basic account information required to
          identify and authenticate you:
        </p>
        <ul>
          <li>Name</li>
          <li>Email address</li>
          <li>Profile image</li>
          <li>Google account identifier</li>
        </ul>
        <p>
          Tindahan Tabi does not request access to Gmail, Google Drive, contacts,
          calendars, or other unrelated Google services.
        </p>
      </>
    ),
  },
  {
    heading: 'Store and Customer Information',
    content: (
      <p>
        Store owners may enter business records such as customer details, products,
        credit or utang transactions, payments, balances, due dates, and inventory
        information. Store owners are responsible for entering this information
        lawfully and keeping it accurate.
      </p>
    ),
  },
  {
    heading: 'How We Use Information',
    content: (
      <p>
        Information is used to provide account access, maintain store records, support
        application features, respond to support or security concerns, and improve the
        reliability of Tindahan Tabi. Information is not used to access unrelated Google
        products or services.
      </p>
    ),
  },
  {
    heading: 'Cookies and Authentication Sessions',
    content: (
      <p>
        Tindahan Tabi uses cookies and server-side sessions to keep users signed in,
        protect requests, and complete Google authentication. Blocking required cookies
        may prevent sign-in or other account features from working correctly.
      </p>
    ),
  },
  {
    heading: 'Data Storage and Security',
    content: (
      <p>
        Account and application information is stored by the systems used to operate
        Tindahan Tabi. Passwords are stored as password hashes rather than readable
        passwords, and authenticated areas use access controls. No internet service can
        guarantee absolute security, so users should protect their account credentials
        and devices.
      </p>
    ),
  },
  {
    heading: 'Data Sharing',
    content: (
      <p>
        Information may be processed by service providers needed to operate the
        application, such as hosting, database, and authentication providers. It may
        also be disclosed when required by law, to protect users or the service, or as
        part of a legitimate organizational transfer. Each store owner is responsible
        for how they use or disclose the customer information they enter.
      </p>
    ),
  },
  {
    heading: 'Data Retention',
    content: (
      <p>
        Information may be retained while an account is active and for as long as it is
        reasonably needed to provide the service, address security or support matters,
        and meet applicable recordkeeping obligations. Financial records may be subject
        to retention duties that apply to the store owner.
      </p>
    ),
  },
  {
    heading: 'User Choices and Account/Data Deletion',
    content: (
      <p>
        Users may stop using Google Sign-In, update information available through the
        application, or request account and data deletion from the service operator.
        Some information may need to be retained where applicable law or legitimate
        financial recordkeeping requirements apply. Self-service deletion may not be
        available for every record.
      </p>
    ),
  },
  {
    heading: "Children's Privacy",
    content: (
      <p>
        Tindahan Tabi is designed for sari-sari store owners and operators. It is not
        intended for children to create or independently manage accounts. If you believe
        a child has provided account information without appropriate permission, contact
        the service operator.
      </p>
    ),
  },
  {
    heading: 'Changes to This Privacy Policy',
    content: (
      <p>
        This policy may be updated when the service, its data practices, or applicable
        requirements change. The date at the top of this page identifies the latest
        version. Material changes should be reviewed before continuing to use the
        service.
      </p>
    ),
  },
  {
    heading: 'Contact Us',
    content: (
      <p>
        For privacy questions or account and data-deletion requests, contact the
        Tindahan Tabi service operator through the official support channel provided for
        your deployment.
      </p>
    ),
  },
]

function Privacy() {
  return (
    <LegalPage
      title="Privacy Policy"
      introduction="This Privacy Policy explains what information Tindahan Tabi processes, why it is used, and the choices available to users of the service."
      sections={sections}
      relatedLink={{ label: 'Terms of Service', to: '/terms' }}
    />
  )
}

export default Privacy
