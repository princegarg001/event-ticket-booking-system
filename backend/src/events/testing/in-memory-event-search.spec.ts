import { describeEventSearchContract } from './event-search.contract';
import { InMemoryEventRepository } from './in-memory-event.repository';

describeEventSearchContract('in-memory', () => Promise.resolve(new InMemoryEventRepository()));
