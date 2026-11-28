import { useState, type FormEvent } from 'react'
import { Store, UserRound } from 'lucide-react'
import PasswordField from '../components/password-field'
import { useAuthUser } from '../components/auth-user-context'
import { useNotice } from '../components/ledger-context'
import { apiProblem, changeAccountPassword, updateAccountProfile } from '../api/ledger'
import './settings.css'

function Settings() {
  const user = useAuthUser()
  const notify = useNotice()
  const [name, setName] = useState(user.name)
  const [storeName, setStoreName] = useState(user.store_name ?? '')
  const [storePhone, setStorePhone] = useState(user.store_phone ?? '')
  const [storeAddress, setStoreAddress] = useState(user.store_address ?? '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [profileBusy, setProfileBusy] = useState(false)
  const [passwordBusy, setPasswordBusy] = useState(false)

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProfileBusy(true)
    try {
      await updateAccountProfile({
        name: name.trim(),
        store_name: storeName.trim(),
        store_phone: storePhone.trim(),
        store_address: storeAddress.trim(),
      })
      notify({ type: 'success', title: 'Settings Saved', message: 'Your account and store details were updated.' })
    } catch (error) {
      const problem = apiProblem(error)
      notify({ type: 'error', title: 'Unable to save', message: problem.message })
    } finally {
      setProfileBusy(false)
    }
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (password !== passwordConfirmation) {
      notify({ type: 'error', title: 'Passwords do not match', message: 'Enter the same new password in both password fields.' })
      return
    }
    setPasswordBusy(true)
    try {
      await changeAccountPassword({
        current_password: currentPassword,
        password,
        password_confirmation: passwordConfirmation,
      })
      setCurrentPassword('')
      setPassword('')
      setPasswordConfirmation('')
      notify({ type: 'success', title: 'Password Changed', message: 'Your password was updated successfully.' })
    } catch (error) {
      const problem = apiProblem(error)
      notify({ type: 'error', title: 'Unable to change password', message: problem.message })
    } finally {
      setPasswordBusy(false)
    }
  }

  return (
    <div className="settings-page">
      <header className="ledger-page-heading">
        <div>
          <p className="dashboard__eyebrow">Account</p>
          <h1>Settings</h1>
          <p>Manage your account and store information.</p>
        </div>
      </header>

      <div className="settings-grid">
        <form className="ledger-card settings-card" onSubmit={saveProfile}>
          <div className="settings-card__title">
            <UserRound size={20} aria-hidden="true" />
            <h2>Account &amp; Store</h2>
          </div>
          <label className="ledger-field">
            Your Name
            <input value={name} onChange={(event) => setName(event.target.value)} maxLength={255} required />
          </label>
          <div className="settings-card__title settings-card__title--store">
            <Store size={20} aria-hidden="true" />
            <h2>Store Details</h2>
          </div>
          <label className="ledger-field">
            Store Name
            <input value={storeName} onChange={(event) => setStoreName(event.target.value)} maxLength={255} placeholder="Tindahan ni..." />
          </label>
          <label className="ledger-field">
            Store Phone
            <input value={storePhone} onChange={(event) => setStorePhone(event.target.value)} maxLength={40} inputMode="tel" placeholder="0912 345 6789" />
          </label>
          <label className="ledger-field">
            Store Address
            <textarea value={storeAddress} onChange={(event) => setStoreAddress(event.target.value)} maxLength={500} rows={3} placeholder="Street, barangay, municipality" />
          </label>
          <div className="ledger-actions">
            <button className="ledger-button" type="submit" disabled={profileBusy}>
              {profileBusy ? 'Saving…' : 'Save Account Settings'}
            </button>
          </div>
        </form>

        <form className="ledger-card settings-card" onSubmit={savePassword}>
          <div className="settings-card__title">
            <h2>Change Password</h2>
          </div>
          <PasswordField id="current-password" name="current_password" label="Current Password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
          <PasswordField id="new-password" name="password" label="New Password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          <PasswordField id="confirm-password" name="password_confirmation" label="Confirm New Password" autoComplete="new-password" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} required />
          <div className="ledger-actions">
            <button className="ledger-button" type="submit" disabled={passwordBusy}>
              {passwordBusy ? 'Changing…' : 'Change Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default Settings
