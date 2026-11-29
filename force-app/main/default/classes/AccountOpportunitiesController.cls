/**
 * Serves the accountOpenOpportunities LWC: the open Opportunities of an Account, soonest close date first,
 * with their at-risk flag and reason. Runs in user mode, so sharing and field-level security apply.
 */
public with sharing class AccountOpportunitiesController {
  @TestVisible
  private static final Integer MAX_ROWS = 10;
  @TestVisible
  private static final String LOAD_ERROR = 'The open opportunities could not be loaded. Ask your admin to check your access.';

  /**
   * Open Opportunities of an Account (at most MAX_ROWS) plus the total number of open ones.
   */
  public class Result {
    @AuraEnabled
    public Id accountId;
    @AuraEnabled
    public List<Opportunity> records;
    @AuraEnabled
    public Integer totalCount;

    /**
     * Builds the result for one Account.
     *
     * @param accountId Account the result belongs to (lets the LWC drop results for an earlier recordId)
     * @param records Opportunities to show
     * @param totalCount number of open Opportunities on the Account the user can see
     */
    public Result(Id accountId, List<Opportunity> records, Integer totalCount) {
      this.accountId = accountId;
      this.records = records;
      this.totalCount = totalCount;
    }
  }

  /**
   * Returns the open Opportunities of an Account, ordered by CloseDate ascending, then Name ascending.
   *
   * @param accountId Account whose Opportunities are returned
   * @return up to 10 open Opportunities and the total count; empty when accountId is null
   * @throws AuraHandledException when the user lacks object or field access
   * @example
   * AccountOpportunitiesController.Result result = AccountOpportunitiesController.getOpenOpportunities(accountId);
   */
  @AuraEnabled(cacheable=true)
  public static Result getOpenOpportunities(Id accountId) {
    if (accountId == null) {
      return new Result(null, new List<Opportunity>(), 0);
    }
    try {
      List<Opportunity> records = [
        SELECT
          Id,
          Name,
          StageName,
          CloseDate,
          Amount,
          At_Risk__c,
          At_Risk_Reason__c
        FROM Opportunity
        WHERE AccountId = :accountId AND IsClosed = FALSE
        WITH USER_MODE
        ORDER BY CloseDate ASC, Name ASC
        LIMIT :MAX_ROWS
      ];
      Integer totalCount = [
        SELECT COUNT()
        FROM Opportunity
        WHERE AccountId = :accountId AND IsClosed = FALSE
        WITH USER_MODE
      ];
      return new Result(accountId, records, totalCount);
    } catch (QueryException e) {
      AuraHandledException userError = new AuraHandledException(LOAD_ERROR);
      userError.setMessage(LOAD_ERROR);
      userError.initCause(e);
      throw userError;
    }
  }
}
