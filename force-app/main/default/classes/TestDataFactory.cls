/**
 * Creates test data with sensible defaults. Names, emails and usernames carry a running number so they stay unique
 * across every call in a test (the org's duplicate rules match on them).
 */
@IsTest
public class TestDataFactory {
  public static final String OPEN_STAGE = 'Prospecting';
  public static final String CLOSED_WON_STAGE = 'Closed Won';
  public static final String CLOSED_LOST_STAGE = 'Closed Lost';
  private static final String STANDARD_USER_PROFILE = 'Standard User';
  private static Integer sequence = 0;

  private static Integer nextNumber() {
    sequence++;
    return sequence;
  }

  /**
   * Accounts with unique names.
   *
   * @param count number of Accounts
   * @param doInsert insert the records before returning them
   * @return Accounts with unique names
   */
  public static List<Account> createAccounts(Integer count, Boolean doInsert) {
    List<Account> accounts = new List<Account>();
    for (Integer i = 0; i < count; i++) {
      accounts.add(new Account(Name = 'Factory Account ' + nextNumber()));
    }
    if (doInsert) {
      insert as user accounts;
    }
    return accounts;
  }

  /**
   * One Account with a unique name.
   *
   * @param doInsert insert the record before returning it
   * @return one Account with a unique name
   */
  public static Account createAccount(Boolean doInsert) {
    return createAccounts(1, doInsert)[0];
  }

  /**
   * Open Opportunities (stage Prospecting, close date in 30 days) on one Account.
   *
   * @param accountId parent Account
   * @param count number of Opportunities
   * @param doInsert insert the records before returning them
   * @return Opportunities with unique names
   */
  public static List<Opportunity> createOpportunities(
    Id accountId,
    Integer count,
    Boolean doInsert
  ) {
    List<Opportunity> opportunities = new List<Opportunity>();
    for (Integer i = 0; i < count; i++) {
      opportunities.add(
        new Opportunity(
          Name = 'Factory Opportunity ' + nextNumber(),
          AccountId = accountId,
          StageName = OPEN_STAGE,
          CloseDate = Date.today().addDays(30),
          Amount = 10000
        )
      );
    }
    if (doInsert) {
      insert as user opportunities;
    }
    return opportunities;
  }

  /**
   * Inserts a Standard User and, if given, assigns a permission set. Run this inside
   * System.runAs(new User(Id = UserInfo.getUserId())) when the test also inserts non-setup records.
   *
   * @param permissionSetName API name of the permission set to assign, or null for none
   * @return the inserted user
   */
  public static User createStandardUser(String permissionSetName) {
    Profile standardProfile = [
      SELECT Id
      FROM Profile
      WHERE Name = :STANDARD_USER_PROFILE
      WITH USER_MODE
      LIMIT 1
    ];
    String uniqueKey = String.valueOf(Datetime.now().getTime()) + nextNumber();
    User testUser = new User(
      FirstName = 'Factory',
      LastName = 'User ' + uniqueKey,
      Email = 'factory.user' + uniqueKey + '@example.com',
      Username = 'factory.user' + uniqueKey + '@example.com.lab',
      Alias = 'fuser',
      TimeZoneSidKey = 'Europe/Berlin',
      LocaleSidKey = 'en_US',
      EmailEncodingKey = 'UTF-8',
      LanguageLocaleKey = 'en_US',
      ProfileId = standardProfile.Id
    );
    insert as user testUser;
    if (permissionSetName != null) {
      PermissionSet permissionSet = [
        SELECT Id
        FROM PermissionSet
        WHERE Name = :permissionSetName
        WITH USER_MODE
        LIMIT 1
      ];
      insert as user new PermissionSetAssignment(
        AssigneeId = testUser.Id,
        PermissionSetId = permissionSet.Id
      );
    }
    return testUser;
  }
}
