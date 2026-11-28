@IsTest
private class LabAccountSearchTest {
  @IsTest
  static void returnsAccountsWhoseNameContainsSearchText() {
    insert new List<Account>{
      new Account(Name = 'LabSearch Alpha Match 7f3k'),
      new Account(Name = 'LabSearch Beta Other 9q2m')
    };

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
    insert new Account(Name = 'LabSearch Quote 4x8p');

    Test.startTest();
    List<Account> results = LabAccountSearch.findByName('\' OR Name LIKE \'');
    Test.stopTest();

    Assert.areEqual(
      0,
      results.size(),
      'A quote in the input must not alter the query'
    );
  }
}
