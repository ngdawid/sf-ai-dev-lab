@IsTest
private class LabAccountSearchTest {
  @IsTest
  static void returnsAccountsWhoseNameContainsSearchText() {
    TestDataFactory.createAccounts(
      new List<String>{
        'LabSearch Alpha Match 7f3k',
        'LabSearch Beta Other 9q2m'
      }
    );

    Test.startTest();
    List<Account> results = LabAccountSearch.findByName('Alpha Match 7f3k');
    Test.stopTest();

    Assert.areEqual(
      1,
      results.size(),
      'Only the account containing the text should match'
    );
    Assert.areEqual(
      'LabSearch Alpha Match 7f3k',
      results[0].Name,
      'Wrong account returned'
    );
  }

  @IsTest
  static void treatsQuoteInSearchTextAsLiteral() {
    TestDataFactory.createAccounts(new List<String>{ 'LabSearch Quote 4x8p' });

    Test.startTest();
    List<Account> results = LabAccountSearch.findByName('\' OR Name LIKE \'');
    Test.stopTest();

    Assert.areEqual(
      0,
      results.size(),
      'A quote in the input must not alter the query'
    );
  }

  // The next two tests pin current behaviour, not desired behaviour. Known
  // issues, left for a separate change: blank and null input are not rejected,
  // there is no LIMIT, and there is no ORDER BY. When that change lands, these
  // tests should fail and be rewritten.

  @IsTest
  static void returnsEveryAccountWhenSearchIsBlank() {
    List<Account> accounts = TestDataFactory.createAccounts(
      new List<String>{
        'LabSearch Blank One 2h6t',
        'LabSearch Blank Two 5r1w',
        'LabSearch Blank Three 8c4n'
      }
    );

    Test.startTest();
    List<Account> results = LabAccountSearch.findByName('');
    Test.stopTest();

    // No ORDER BY, so compare Ids as sets.
    Assert.areEqual(
      new Map<Id, Account>(accounts).keySet(),
      new Map<Id, Account>(results).keySet(),
      'A blank search currently matches every Account'
    );
  }

  @IsTest
  static void matchesLiteralNullTextWhenSearchIsNull() {
    List<Account> accounts = TestDataFactory.createAccounts(
      new List<String>{ 'LabSearch Nullarbor 3j9d', 'LabSearch Plain 6m2b' }
    );

    Test.startTest();
    List<Account> results = LabAccountSearch.findByName(null);
    Test.stopTest();

    Assert.areEqual(
      1,
      results.size(),
      'A null search currently runs LIKE \'%null%\''
    );
    Assert.areEqual(
      accounts[0].Id,
      results[0].Id,
      'Only the name containing "null" should match'
    );
  }
}
