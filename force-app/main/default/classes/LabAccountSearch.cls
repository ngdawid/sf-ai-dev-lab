/**
 * Searches Accounts by name for Lightning components.
 */
public with sharing class LabAccountSearch {
  /**
   * Returns Accounts whose Name contains the given text.
   * @param name text to search for; `%` and `_` keep their LIKE wildcard meaning
   * @return matching Accounts with Id and Name
   */
  @AuraEnabled
  public static List<Account> findByName(String name) {
    String pattern = '%' + name + '%';
    return [
      SELECT Id, Name
      FROM Account
      WHERE Name LIKE :pattern
      WITH USER_MODE
    ];
  }
}
