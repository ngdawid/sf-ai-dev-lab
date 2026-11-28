/**
 * Builds test records. Callers pass names that are unique across the test,
 * so the records pass the org's duplicate rules.
 */
@IsTest
public class TestDataFactory {
  /**
   * Builds one Account per name, without inserting.
   * @param names Account names, unique within the test
   * @return the Accounts, in the order of `names`
   */
  public static List<Account> buildAccounts(List<String> names) {
    List<Account> accounts = new List<Account>();
    for (String name : names) {
      accounts.add(new Account(Name = name));
    }
    return accounts;
  }

  /**
   * Builds and inserts one Account per name.
   * @param names Account names, unique within the test
   * @return the inserted Accounts, in the order of `names`
   */
  public static List<Account> createAccounts(List<String> names) {
    List<Account> accounts = buildAccounts(names);
    insert as user accounts;
    return accounts;
  }
}
