/**
 * Assertion printer for the terminal harnesses (engine selftest, live e2e).
 * Deliberately not a test framework: these scripts are run watch-the-output style,
 * and their whole contract is "print every check, exit non-zero if any failed".
 */
export function createHarness() {
  let failed = 0

  const check = (label: string, cond: boolean, detail = ''): void => {
    console.log(`${cond ? '  ok  ' : ' FAIL '} ${label}${detail ? ` — ${detail}` : ''}`)
    if (!cond) failed++
  }

  const section = (title: string): void => {
    console.log(`\n${title}`)
  }

  const head = (title: string): void => {
    console.log(`\n${'─'.repeat(60)}\n${title}\n${'─'.repeat(60)}`)
  }

  /** Prints the verdict and exits — non-zero when any check failed, to gate CI. */
  const finish = (okMessage: string, failMessage: (n: number) => string): never => {
    console.log(failed === 0 ? okMessage : failMessage(failed))
    return process.exit(failed ? 1 : 0)
  }

  return { check, section, head, finish, failures: () => failed }
}
