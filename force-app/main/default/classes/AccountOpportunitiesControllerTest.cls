@IsTest
private class AccountOpportunitiesControllerTest {
  private static final String PERMISSION_SET = 'Opportunity_At_Risk_Manager';
  private static final Integer BULK_COUNT = 251;

  private static User createManager() {
    User manager;
    System.runAs(new User(Id = UserInfo.getUserId())) {
      manager = TestDataFactory.createStandardUser(PERMISSION_SET);
    }
    return manager;
  }

  private static List<Opportunity> createWithCloseDates(
    Id accountId,
    List<Integer> daysFromToday
  ) {
    List<Opportunity> opportunities = TestDataFactory.createOpportunities(
      accountId,
      daysFromToday.size(),
      false
    );
    for (Integer i = 0; i < opportunities.size(); i++) {
      opportunities[i].CloseDate = Date.today().addDays(daysFromToday[i]);
    }
    insert as user opportunities;
    return opportunities;
  }

  @IsTest
  static void returnsAtMostTenWhenAccountHasManyOpenOpportunities() {
    System.runAs(createManager()) {
      Account account = TestDataFactory.createAccount(true);
      TestDataFactory.createOpportunities(account.Id, BULK_COUNT, true);

      Test.startTest();
      AccountOpportunitiesController.Result result = AccountOpportunitiesController.getOpenOpportunities(
        account.Id
      );
      Test.stopTest();

      Assert.areEqual(
        AccountOpportunitiesController.MAX_ROWS,
        result.records.size(),
        'Only the first page is returned'
      );
      Assert.areEqual(
        BULK_COUNT,
        result.totalCount,
        'Total counts every open Opportunity'
      );
    }
  }

  @IsTest
  static void returnsSoonestCloseDateFirstWhenAccountHasManyOpenOpportunities() {
    System.runAs(createManager()) {
      Account account = TestDataFactory.createAccount(true);
      List<Integer> daysFromToday = new List<Integer>();
      for (Integer i = BULK_COUNT; i > 0; i--) {
        daysFromToday.add(i);
      }
      createWithCloseDates(account.Id, daysFromToday);

      Test.startTest();
      AccountOpportunitiesController.Result result = AccountOpportunitiesController.getOpenOpportunities(
        account.Id
      );
      Test.stopTest();

      Assert.areEqual(
        AccountOpportunitiesController.MAX_ROWS,
        result.records.size(),
        'A full page must come back, or the order checks below run on nothing'
      );
      for (Integer i = 0; i < result.records.size(); i++) {
        Assert.areEqual(
          Date.today().addDays(i + 1),
          result.records[i].CloseDate,
          'Row ' + i + ' is out of order'
        );
      }
    }
  }

  @IsTest
  static void ordersByNameWhenCloseDatesAreEqual() {
    System.runAs(createManager()) {
      Account account = TestDataFactory.createAccount(true);
      List<Opportunity> opportunities = TestDataFactory.createOpportunities(
        account.Id,
        3,
        false
      );
      opportunities[0].Name = 'Charlie deal';
      opportunities[1].Name = 'Alpha deal';
      opportunities[2].Name = 'Bravo deal';
      insert as user opportunities;

      Test.startTest();
      AccountOpportunitiesController.Result result = AccountOpportunitiesController.getOpenOpportunities(
        account.Id
      );
      Test.stopTest();

      Assert.areEqual(
        'Alpha deal',
        result.records[0].Name,
        'Same close date: ordered by name'
      );
      Assert.areEqual(
        'Bravo deal',
        result.records[1].Name,
        'Same close date: ordered by name'
      );
      Assert.areEqual(
        'Charlie deal',
        result.records[2].Name,
        'Same close date: ordered by name'
      );
    }
  }

  @IsTest
  static void excludesClosedOpportunities() {
    System.runAs(createManager()) {
      Account account = TestDataFactory.createAccount(true);
      List<Opportunity> opportunities = TestDataFactory.createOpportunities(
        account.Id,
        4,
        false
      );
      opportunities[0].StageName = TestDataFactory.CLOSED_WON_STAGE;
      opportunities[1].StageName = TestDataFactory.CLOSED_LOST_STAGE;
      insert as user opportunities;
      Set<Id> openIds = new Set<Id>{ opportunities[2].Id, opportunities[3].Id };

      Test.startTest();
      AccountOpportunitiesController.Result result = AccountOpportunitiesController.getOpenOpportunities(
        account.Id
      );
      Test.stopTest();

      Assert.areEqual(
        openIds,
        new Map<Id, Opportunity>(result.records).keySet(),
        'Only open Opportunities'
      );
      Assert.areEqual(
        openIds.size(),
        result.totalCount,
        'Total counts only open Opportunities'
      );
    }
  }

  @IsTest
  static void excludesOpportunitiesOfOtherAccounts() {
    System.runAs(createManager()) {
      List<Account> accounts = TestDataFactory.createAccounts(2, true);
      Opportunity own = TestDataFactory.createOpportunities(
        accounts[0].Id,
        1,
        true
      )[0];
      TestDataFactory.createOpportunities(accounts[1].Id, 2, true);

      Test.startTest();
      AccountOpportunitiesController.Result result = AccountOpportunitiesController.getOpenOpportunities(
        accounts[0].Id
      );
      Test.stopTest();

      Assert.areEqual(
        1,
        result.records.size(),
        'Only the Account own Opportunity'
      );
      Assert.areEqual(
        own.Id,
        result.records[0].Id,
        'Only the Account own Opportunity'
      );
      Assert.areEqual(1, result.totalCount, 'Total counts only this Account');
    }
  }

  @IsTest
  static void returnsAtRiskFlagAndReason() {
    System.runAs(createManager()) {
      Account account = TestDataFactory.createAccount(true);
      Opportunity opportunity = TestDataFactory.createOpportunities(
        account.Id,
        1,
        false
      )[0];
      opportunity.At_Risk__c = true;
      opportunity.At_Risk_Reason__c = 'Budget';
      insert as user opportunity;

      Test.startTest();
      AccountOpportunitiesController.Result result = AccountOpportunitiesController.getOpenOpportunities(
        account.Id
      );
      Test.stopTest();

      Assert.isTrue(result.records[0].At_Risk__c, 'Flag is returned');
      Assert.areEqual(
        'Budget',
        result.records[0].At_Risk_Reason__c,
        'Reason is returned'
      );
    }
  }

  @IsTest
  static void returnsEmptyResultWhenAccountHasNoOpenOpportunities() {
    System.runAs(createManager()) {
      Account account = TestDataFactory.createAccount(true);

      Test.startTest();
      AccountOpportunitiesController.Result result = AccountOpportunitiesController.getOpenOpportunities(
        account.Id
      );
      Test.stopTest();

      Assert.isTrue(result.records.isEmpty(), 'No rows');
      Assert.areEqual(0, result.totalCount, 'Total is zero');
    }
  }

  @IsTest
  static void returnsRequestedAccountIdWithResult() {
    System.runAs(createManager()) {
      Account account = TestDataFactory.createAccount(true);

      Test.startTest();
      AccountOpportunitiesController.Result result = AccountOpportunitiesController.getOpenOpportunities(
        account.Id
      );
      Test.stopTest();

      Assert.areEqual(
        account.Id,
        result.accountId,
        'Result names its Account so the LWC can drop stale results'
      );
    }
  }

  @IsTest
  static void returnsEmptyResultWhenAccountIdIsNull() {
    System.runAs(createManager()) {
      Test.startTest();
      AccountOpportunitiesController.Result result = AccountOpportunitiesController.getOpenOpportunities(
        null
      );
      Test.stopTest();

      Assert.isTrue(result.records.isEmpty(), 'No rows');
      Assert.areEqual(0, result.totalCount, 'Total is zero');
    }
  }

  @IsTest
  static void throwsAuraHandledExceptionWhenUserLacksPermissionSet() {
    User userWithoutAccess;
    System.runAs(new User(Id = UserInfo.getUserId())) {
      userWithoutAccess = TestDataFactory.createStandardUser(null);
    }
    System.runAs(userWithoutAccess) {
      Account account = TestDataFactory.createAccount(true);

      Test.startTest();
      try {
        AccountOpportunitiesController.getOpenOpportunities(account.Id);
        Assert.fail('Expected AuraHandledException without field access');
      } catch (AuraHandledException e) {
        Assert.areEqual(
          AccountOpportunitiesController.LOAD_ERROR,
          e.getMessage(),
          'User-facing message only'
        );
      }
      Test.stopTest();
    }
  }

  @IsTest
  static void rejectsFlagWithoutReason() {
    System.runAs(createManager()) {
      Account account = TestDataFactory.createAccount(true);
      Opportunity opportunity = TestDataFactory.createOpportunities(
        account.Id,
        1,
        false
      )[0];
      opportunity.At_Risk__c = true;

      Test.startTest();
      Database.SaveResult saveResult = Database.insert(
        opportunity,
        false,
        AccessLevel.USER_MODE
      );
      Test.stopTest();

      Assert.isFalse(
        saveResult.isSuccess(),
        'Flag without reason must be rejected'
      );
      Assert.areEqual(
        StatusCode.FIELD_CUSTOM_VALIDATION_EXCEPTION,
        saveResult.getErrors()[0].getStatusCode(),
        'Rejected by the validation rule'
      );
    }
  }
}
